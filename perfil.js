// configuracion inicial y verificacion de sesion

const API_URL = "api"

function verificarSesion() {
  const isLoggedIn = localStorage.getItem("isLoggedIn")
  const token = localStorage.getItem("token")
  return isLoggedIn && token
}

// proteccion del acceso
document.addEventListener("DOMContentLoaded", async () => {
  if (!verificarSesion()) {
    alert("Debes iniciar sesión para acceder a esta página")
    window.location.href = "acceso.html"
    return
  }

  await cargarPerfilUsuario()
})

//Carga de datos al perfil desde la API
async function cargarPerfilUsuario() {
  try {
    const token = localStorage.getItem("token")

    const response = await fetch(`${API_URL}/perfil.php`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (data.success) {
      const usuario = data.usuario

      // Actualizar localStorage con datos actualizados
      localStorage.setItem("usuarioActual", JSON.stringify(usuario))

      // Actualizar información personal
      const infoItems = document.querySelectorAll(".profile-info .info-item span")
      if (infoItems.length >= 5) {
        infoItems[0].textContent = usuario.nombre
        infoItems[1].textContent = usuario.email
        infoItems[2].textContent = usuario.email
        infoItems[3].textContent = formatearFecha(usuario.miembro_desde)
        infoItems[4].textContent = formatearFecha(usuario.miembro_desde)
      }

      // Actualizar saldo
      actualizarSaldoDisplay(usuario.saldo)

      // Cargar últimas transacciones
      await cargarUltimasTransacciones()
    } else {
      if (response.status === 401) {
        alert("Sesión expirada. Por favor inicia sesión nuevamente.")
        localStorage.clear()
        window.location.href = "acceso.html"
      } else {
        alert("Error al cargar perfil")
      }
    }
  } catch (error) {
    console.error("Error:", error)
    alert("Error de conexión con el servidor")
  }
}

//Actualiza el saldo en la interfaz
function actualizarSaldoDisplay(saldo) {
  const balanceElements = document.querySelectorAll(".balance-amount")
  balanceElements.forEach((elem) => {
    elem.textContent = `$${Number(saldo).toFixed(2)}`
  })
}

//Carga las ultimas transacciones
async function cargarUltimasTransacciones() {
  try {
    const token = localStorage.getItem("token")

    const response = await fetch(`${API_URL}/transacciones.php`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (data.success) {
      const ultimas5 = data.transacciones.slice(0, 5)

      const tbody = document.querySelector(".transactions-table tbody")
      if (!tbody) return

      tbody.innerHTML = ""

      ultimas5.forEach((trans) => {
        const row = document.createElement("tr")

        const tipoClass =
          trans.tipo === "ganancia"
            ? "win"
            : trans.tipo === "apuesta"
              ? "bet"
              : trans.tipo === "deposito"
                ? "deposit"
                : "withdrawal"

        const tipoTexto =
          trans.tipo === "ganancia"
            ? "Ganancia"
            : trans.tipo === "apuesta"
              ? "Apuesta"
              : trans.tipo === "deposito"
                ? "Depósito"
                : "Retiro"

        const montoClass = trans.tipo === "deposito" || trans.tipo === "ganancia" ? "positive" : "negative"
        const montoSigno = trans.tipo === "deposito" || trans.tipo === "ganancia" ? "+" : "-"

        row.innerHTML = `
            <td>${formatearFechaHora(trans.fecha)}</td>
            <td><span class="transaction-type ${tipoClass}">${tipoTexto}</span></td>
            <td class="amount ${montoClass}">${montoSigno}$${Math.abs(trans.monto).toFixed(2)}</td>
            <td>$${Number(trans.monto).toFixed(2)}</td>
        `

        tbody.appendChild(row)
      })
    }
  } catch (error) {
    console.error("Error:", error)
  }
}

//Formateo de fechas (corrige las fechas)
function formatearFecha(isoString) {
  const fecha = new Date(isoString)
  return fecha.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

function formatearFechaHora(isoString) {
  const fecha = new Date(isoString)
  return (
    fecha.toLocaleDateString("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }) +
    " " +
    fecha.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })
  )
}
