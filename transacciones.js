// configuracion y verificacion de sesion

const API_URL = "api"

function verificarSesion() {
  return localStorage.getItem("usuarioActual") !== null && localStorage.getItem("token") !== null
}

//Inicio cuando se carga la pagina
document.addEventListener("DOMContentLoaded", () => {
  if (!verificarSesion()) {
    alert("Debes iniciar sesión")
    window.location.href = "acceso.html"
    return
  }

  cargarSaldoActual()
  cargarHistorialCompleto()
  configurarFormularios()
  configurarFiltros()
})

//Carga saldo actual desde la API
async function cargarSaldoActual() {
  try {
    const token = localStorage.getItem("token")

    const response = await fetch(`${API_URL}/saldo.php`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (data.success) {
      const saldoElement = document.querySelector(".current-balance .balance-amount")
      if (saldoElement) {
        saldoElement.textContent = `$${Number(data.saldo).toFixed(2)}`
      }
    }
  } catch (error) {
    console.error("Error:", error)
  }
}

//Configuracion de formularios- despositos y retiros
function configurarFormularios() {
  // Formulario de depósito
  const depositForm = document.querySelector(".deposit-form")
  if (depositForm) {
    depositForm.addEventListener("submit", (e) => {
      e.preventDefault()
      procesarDeposito()
    })
  }

  // Formulario de retiro
  const withdrawalForm = document.querySelector(".withdrawal-form")
  if (withdrawalForm) {
    withdrawalForm.addEventListener("submit", (e) => {
      e.preventDefault()
      procesarRetiro()
    })
  }
}

///Proceso de desposito
// Lee monto y metodo
async function procesarDeposito() {
  const monto = Number.parseFloat(document.getElementById("depositAmount").value)
  const metodo = document.getElementById("depositMethod").value
  
  //validacion
  if (!monto || monto < 10 || monto > 10000) {
    alert("El monto debe estar entre $10 y $10,000")
    return
  }

  if (!metodo) {
    alert("Por favor selecciona un método de pago")
    return
  }

  //Llama a la API
  try {
    const token = localStorage.getItem("token")

    const response = await fetch(`${API_URL}/transacciones.php`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tipo: "deposito",
        monto: monto,
        metodo: metodo,
        descripcion: `Depósito - ${getNombreMetodo(metodo)}`,
      }),
    })

    const data = await response.json()

    //Respuesta
    if (data.success) {
      alert(`¡Depósito exitoso! Se agregaron $${monto.toFixed(2)} a tu cuenta.`)

      // Actualizar UI
      await cargarSaldoActual()
      await cargarHistorialCompleto()
      document.querySelector(".deposit-form").reset()
    } else {
      alert(data.message || "Error al procesar depósito")
    }
  } catch (error) {
    console.error("Error:", error)
    alert("Error de conexión con el servidor")
  }
}

//Proceso de retiro

async function procesarRetiro() {
  const monto = Number.parseFloat(document.getElementById("withdrawalAmount").value)
  const metodo = document.getElementById("withdrawalMethod").value

  if (!monto || monto < 10) {
    alert("El monto mínimo de retiro es $10")
    return
  }

  if (!metodo) {
    alert("Por favor selecciona un método de retiro")
    return
  }

  try {
    const token = localStorage.getItem("token")

    const response = await fetch(`${API_URL}/transacciones.php`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      //Se envia a la API
      body: JSON.stringify({
        tipo: "retiro",
        monto: monto,
        metodo: metodo,
        descripcion: `Retiro - ${getNombreMetodo(metodo)}`,
      }),
    })

    const data = await response.json()

    if (data.success) {
      alert(`¡Retiro exitoso! Se han retirado $${monto.toFixed(2)} de tu cuenta.`)

      // Actualizar UI
      await cargarSaldoActual()
      await cargarHistorialCompleto()
      document.querySelector(".withdrawal-form").reset()
    } else {
      alert(data.message || "Error al procesar retiro")
    }
  } catch (error) {
    console.error("Error:", error)
    alert("Error de conexión con el servidor")
  }
}

//Carga historial completo (depositos,retiros,apuesta,ganancias)
async function cargarHistorialCompleto() {
  try {
    const token = localStorage.getItem("token")

    // Leemos los filtros desde los nuevos ids del HTML
    const tipo = document.getElementById("filterType")?.value || "todas"
    const rango = document.getElementById("filterRange")?.value || "all"

    let url = `${API_URL}/transacciones.php`
    if (tipo !== "todas") {
      // Esto se pasa tal cual al backend: 'deposito', 'retiro', 'apuesta', 'ganancia'
      url += `?tipo=${tipo}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (data.success) {
      const tbody = document.querySelector(".history-table tbody")
      if (!tbody) return

      tbody.innerHTML = ""

      // Aplicar filtro por rango de fechas en el FRONT (el backend aún no lo hace)
      let transacciones = data.transacciones

      if (rango !== "all") {
        const ahora = new Date()
        let dias = 0

        switch (rango) {
          case "7days":
            dias = 7
            break
          case "30days":
            dias = 30
            break
          case "90days":
            dias = 90
            break
          default:
            dias = 0
        }

        if (dias > 0) {
          const limiteMs = dias * 24 * 60 * 60 * 1000
          transacciones = transacciones.filter((trans) => {
            const fecha = new Date(trans.fecha) // asume formato tipo '2025-11-30 12:34:56'
            return ahora - fecha <= limiteMs
          })
        }
      }

      // Pintar las filas usando 'transacciones' ya filtradas
      transacciones.forEach((trans) => {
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
            <td>${trans.descripcion || ""}</td>
            <td class="amount ${montoClass}">${montoSigno}$${Math.abs(trans.monto).toFixed(2)}</td>
            <td>$${Number(trans.monto).toFixed(2)}</td>
            <td><span class="status completed">${trans.estado}</span></td>
        `

        tbody.appendChild(row)
      })

      // Si después de filtrar no hay transacciones, mostramos un mensaje
      if (transacciones.length === 0) {
        const row = document.createElement("tr")
        row.innerHTML = `<td colspan="6" style="text-align: center;">No hay transacciones para los filtros seleccionados.</td>`
        tbody.appendChild(row)
      }
    }
  } catch (error) {
    console.error("Error:", error)
  }
}


//Filtros del historial
function configurarFiltros() {
  const filtros = document.querySelectorAll(".filter-select")
  filtros.forEach((filtro) => {
    filtro.addEventListener("change", aplicarFiltros)
  })
}

function aplicarFiltros() {
  cargarHistorialCompleto()
}


//Nombre de metodo de pagos
function getNombreMetodo(metodo) {
  const metodos = {
    "credit-card": "Tarjeta de Crédito",
    "debit-card": "Tarjeta de Débito",
    "bank-transfer": "Transferencia Bancaria",
    "e-wallet": "Billetera Electrónica",
  }
  return metodos[metodo] || metodo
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
