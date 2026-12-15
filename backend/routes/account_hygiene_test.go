package routes_test

import (
	"fmt"
	"testing"

	"casadelrey/backend/models"

	"github.com/stretchr/testify/require"
)

func TestAccountEmailsAreNormalized(t *testing.T) {
	f := newSecurityFixture(t)

	// El admin crea una cuenta con espacios y mayusculas: se guarda canonica.
	create := map[string]string{"name": "  Persona Nueva ", "email": "  Persona.Nueva@Example.INVALID ", "password": "ValidPassword123!", "role": "member"}
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/users", "admin", create), 201)
	var created models.User
	require.NoError(t, f.db.Where("name = ?", "Persona Nueva").First(&created).Error)
	require.Equal(t, "persona.nueva@example.invalid", created.Email)

	// El mismo correo con otra capitalizacion es un duplicado.
	create["email"] = "PERSONA.NUEVA@example.invalid"
	assertStatus(t, f.req(t, "POST", "/api/v1/admin/users", "admin", create), 409)

	// Cuentas antiguas guardadas con mayusculas siguen entrando, y el login
	// tolera espacios y mayusculas.
	legacy := f.users["member"]
	require.NoError(t, f.db.Model(&legacy).Update("email", "Member.Legacy@Example.Invalid").Error)
	login := map[string]string{"email": "  MEMBER.LEGACY@example.invalid ", "password": "InitialPassword123!"}
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/login", "", login), 200)

	// Olvide mi contrasena encuentra la cuenta sin importar mayusculas.
	assertStatus(t, f.req(t, "POST", "/api/v1/auth/forgot-password", "", map[string]string{"email": " member.LEGACY@EXAMPLE.invalid"}), 200)
	require.NoError(t, f.db.First(&legacy, legacy.ID).Error)
	require.NotNil(t, legacy.ResetToken, "debio generarse un token de reseteo")

	// Voluntario -> usuario: el correo del formulario publico se normaliza.
	v := models.Volunteer{Name: "Voluntaria", Email: " Voluntaria@Example.INVALID", Status: "pendiente"}
	require.NoError(t, f.db.Create(&v).Error)
	assertStatus(t, f.req(t, "POST", fmt.Sprintf("/api/v1/admin/volunteers/%d/create-user", v.ID), "admin", map[string]string{"password": "ValidPassword123!"}), 201)
	var volunteerUser models.User
	require.NoError(t, f.db.Where("role = ? AND name = ?", "volunteer", "Voluntaria").First(&volunteerUser).Error)
	require.Equal(t, "voluntaria@example.invalid", volunteerUser.Email)
	v2 := models.Volunteer{Name: "Duplicada", Email: "VOLUNTARIA@example.invalid", Status: "pendiente"}
	require.NoError(t, f.db.Create(&v2).Error)
	assertStatus(t, f.req(t, "POST", fmt.Sprintf("/api/v1/admin/volunteers/%d/create-user", v2.ID), "admin", map[string]string{"password": "ValidPassword123!"}), 409)
}

