//Configuración global de la aplicación

// URL de API
const API_URL = "https://udp.coningenio.cl/2025-2/paulinaAltamirano/api"

//Función para hacer peticiones HTTP a la API
 
async function fetchAPI(endpoint, method = "GET", data = null) {

//Lee el token del usuario
  const token = localStorage.getItem("token")

  const options = {
    method: method,
    headers: {
      "Content-Type": "application/json",
    },
  }

  // Agregar token si existe
  if (token) {
    options.headers["Authorization"] = `Bearer ${token}`
  }

  // Agregar body si hay datos y no es GET
  if (data && method !== "GET") {
    options.body = JSON.stringify(data)
  }

  //Hace la peticion
  try {
    const response = await fetch(API_URL + endpoint, options)
    const result = await response.json()

    // Si el token expiró, cerrar sesión
    if (result.message === "Token inválido o expirado") {
      cerrarSesion()
    }

    return result
  } catch (error) {
    console.error("[v0] Error en petición:", error)
    return {
    //Si falla la conexion (red,servidor,cors)
      success: false,
      message: "Error de conexión con el servidor",
    }
  }
}


//Obtener usuario actual
 
function getCurrentUser() {
  const userData = localStorage.getItem("usuarioActual")
  return userData ? JSON.parse(userData) : null
}


//Guardar usuario

function saveUser(user) {
  localStorage.setItem("usuarioActual", JSON.stringify(user))
}

//Verifica autenticacion
function isAuthenticated() {
  return localStorage.getItem("token") !== null
}

//Protege paginas privadas
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = "acceso.html"
  }
}

//Cerrar sesion
function cerrarSesion() {
  localStorage.clear()
  window.location.href = "index.html"
}

//Muestra mensajes genericos
function showMessage(selector, message, type = "info") {
  const element = document.querySelector(selector)
  if (element) {
    element.textContent = message
    element.className = `mensaje mensaje-${type}`
    element.style.display = "block"
  }
}

//Formatear moneda
function formatCurrency(amount) {
  return (
    "$" +
    Number.parseFloat(amount)
      .toFixed(2)
      .replace(/\d(?=(\d{3})+\.)/g, "$&,")
  )
}
