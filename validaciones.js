// Validación de formularios y autenticación

const API_URL = "api"

// Función para validar el login
async function validarLogin(button) {
  const email = document.getElementById("loginUsername").value.trim()
  const password = document.getElementById("loginPassword").value.trim()
  const alerta = document.getElementById("alertaLogin")

  // Limpiar estados previos
  document.querySelectorAll(".form-group").forEach((group) => {
    group.classList.remove("is-invalid")
  })
  alerta.style.display = "none"

  // Validar campos vacíos
  if (!email || !password) {
    alerta.textContent = "Error! Todos los campos son obligatorios."
    alerta.style.display = "block"
    if (!email) document.getElementById("loginUsername").parentElement.classList.add("is-invalid")
    if (!password) document.getElementById("loginPassword").parentElement.classList.add("is-invalid")
    return false
  }

  //Llamado a  la API
  try {
    button.disabled = true
    button.textContent = "Iniciando sesión..."

    const response = await fetch(`${API_URL}/login.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    //Ingreso exitoso
    if (data.success) {
      // Guardar token y usuario en localStorage
      localStorage.setItem("token", data.token)
      localStorage.setItem("usuarioActual", JSON.stringify(data.usuario))
      localStorage.setItem("isLoggedIn", "true")

      window.location.href = "perfil.html"
    } else {
      alerta.textContent = data.message || "Error al iniciar sesión"
      alerta.style.display = "block"
      document.getElementById("loginUsername").parentElement.classList.add("is-invalid")
      document.getElementById("loginPassword").parentElement.classList.add("is-invalid")
    }
  } 
  //Manejo de errores y restaurar boton
  catch (error) {
    console.error("Error:", error)
    alerta.textContent = "Error de conexión con el servidor"
    alerta.style.display = "block"
  } finally {
    button.disabled = false
    button.textContent = "Iniciar Sesión"
  }

  return false
}

// Validar formulario de registro
async function validarRegistro(event) {
  event.preventDefault()

  const nombre = document.getElementById("fullName").value.trim()
  const email = document.getElementById("email").value.trim()
  const password = document.getElementById("password").value
  const confirmPassword = document.getElementById("confirmPassword").value
  const fechaNacimiento = document.getElementById("birthDate").value

  // Validaciones básicas (campos vacios)
  if (!nombre || !email || !password || !confirmPassword || !fechaNacimiento) {
    alert("Todos los campos son obligatorios")
    return false
  }

  // Validar email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    alert("El correo electrónico no es válido")
    return false
  }

  // Validar contraseña
  if (password.length < 6) {
    alert("La contraseña debe tener al menos 6 caracteres")
    return false
  }

  if (password !== confirmPassword) {
    alert("Las contraseñas no coinciden")
    return false
  }

  // Validar edad (mayor de 18 años)
  const fechaNac = new Date(fechaNacimiento)
  const hoy = new Date()
  let edad = hoy.getFullYear() - fechaNac.getFullYear()
  const mes = hoy.getMonth() - fechaNac.getMonth()
  if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNac.getDate())) {
    edad--
  }

  if (edad < 18) {
    alert("Debes ser mayor de 18 años para registrarte")
    return false
  }

  //Llamada a la API de registro
  try {
    const submitBtn = event.target.querySelector('button[type="submit"]')
    submitBtn.disabled = true
    submitBtn.textContent = "Registrando..."

    const response = await fetch(`${API_URL}/registro.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        nombre,
        email,
        password,
        fechaNacimiento,
      }),
    })

    const data = await response.json()

    if (data.success) {
      alert("¡Registro exitoso! Ahora puedes iniciar sesión.")
      window.location.href = "acceso.html"
    } else {
      alert(data.message || "Error al registrar usuario")
      submitBtn.disabled = false
      submitBtn.textContent = "Crear Cuenta"
    }
  } catch (error) {
    console.error("Error:", error)
    alert("Error de conexión con el servidor")
  }

  return false
}

// Verificar si el usuario está logueado
function verificarSesion() {
  const isLoggedIn = localStorage.getItem("isLoggedIn")
  const token = localStorage.getItem("token")

  if (!isLoggedIn || !token) {
    alert("Debes iniciar sesión para acceder a esta página")
    window.location.href = "acceso.html"
    return false
  }

  return true
}

// Cerrar sesión
function cerrarSesion() {
  localStorage.removeItem("isLoggedIn")
  localStorage.removeItem("usuarioActual")
  localStorage.removeItem("token")
  window.location.href = "index.html"
}
