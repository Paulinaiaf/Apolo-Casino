/// Logica del juego de la ruleta

// Configuración de la ruleta europea
const NUMEROS_ROJOS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]
const NUMEROS_NEGROS = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35]

let fichaSeleccionada = 50
let apuestasActuales = []
let juegoEnCurso = false
let tiempoRestante = 30
let intervaloTimer = null

const API_URL = "api"

//Verificacion de sesion y comienzo del juego
function verificarSesion() {
  return localStorage.getItem("token") !== null
}

document.addEventListener("DOMContentLoaded", () => {
  if (!verificarSesion()) {
    alert("Debes iniciar sesión")
    window.location.href = "acceso.html"
    return
  }

  inicializarJuego()
  cargarHistorial()
  configurarControles()
})

//Cargar saldo actual desde la API
async function inicializarJuego() {
  await cargarSaldoActual()
  iniciarTemporizador()
}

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
      actualizarSaldoDisplay(data.saldo)

      // Actualizar localStorage
      const usuario = JSON.parse(localStorage.getItem("usuarioActual") || "{}")
      usuario.saldo = data.saldo
      localStorage.setItem("usuarioActual", JSON.stringify(usuario))
    }
  } catch (error) {
    console.error("Error:", error)
  }
}

//Conecta los controles de la ruleta
function configurarControles() {
  // Selección de fichas
  const chips = document.querySelectorAll(".chip")
  //Fichas
  chips.forEach((chip) => {
    chip.addEventListener("click", function () {
      chips.forEach((c) => c.classList.remove("active"))
      this.classList.add("active")
      fichaSeleccionada = Number.parseFloat(this.dataset.value)
    })
  })

  // Botones de apuesta simple
  const betBtns = document.querySelectorAll(".bet-btn")
  betBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      if (!juegoEnCurso) {
        realizarApuesta(this.dataset.bet)
      }
    })
  })

  // Botones de números
  const numberBtns = document.querySelectorAll(".number-btn")
  numberBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      if (!juegoEnCurso) {
        realizarApuestaNumero(Number.parseInt(this.dataset.number))
      }
    })
  })

  // Botón limpiar apuestas
  const clearBtn = document.querySelector(".betting-actions .btn-secondary")
  if (clearBtn) {
    clearBtn.addEventListener("click", limpiarApuestas)
  }

  // Botón confirmar apuestas
  const confirmBtn = document.querySelector(".betting-actions .btn-primary")
  if (confirmBtn) {
    confirmBtn.addEventListener("click", confirmarApuestas)
  }

  // Botón girar ruleta
  const spinBtn = document.querySelector(".game-actions .btn-primary")
  if (spinBtn) {
    spinBtn.addEventListener("click", girarRuleta)
  }
}

///Crea y gestiona las apuestas

function realizarApuesta(tipoApuesta) {
  const usuario = JSON.parse(localStorage.getItem("usuarioActual"))

  if (fichaSeleccionada > usuario.saldo) {
    alert("No tienes suficiente saldo para esta apuesta")
    return
  }

  // Verificar si ya existe una apuesta del mismo tipo
  const apuestaExistente = apuestasActuales.find((a) => a.tipo === tipoApuesta)

  if (apuestaExistente) {
    apuestaExistente.monto += fichaSeleccionada
  } else {
    apuestasActuales.push({
      tipo: tipoApuesta,
      monto: fichaSeleccionada,
    })
  }

  mostrarApuestasActuales()
}
//Apuesta a numeros
function realizarApuestaNumero(numero) {
  const usuario = JSON.parse(localStorage.getItem("usuarioActual"))

  if (fichaSeleccionada > usuario.saldo) {
    alert("No tienes suficiente saldo para esta apuesta")
    return
  }

  const apuestaExistente = apuestasActuales.find((a) => a.tipo === "numero" && a.numero === numero)

  if (apuestaExistente) {
    apuestaExistente.monto += fichaSeleccionada
  } else {
    apuestasActuales.push({
      tipo: "numero",
      numero: numero,
      monto: fichaSeleccionada,
    })
  }

  mostrarApuestasActuales()
}

function mostrarApuestasActuales() {
  const totalApuestas = apuestasActuales.reduce((sum, a) => sum + a.monto, 0)
  console.log(`Apuestas actuales: ${apuestasActuales.length}, Total: $${totalApuestas.toFixed(2)}`)
}

//Limpia y confirma si hay apuestas y si el saldo alcanza
function limpiarApuestas() {
  apuestasActuales = []
  alert("Apuestas limpiadas")
}

function confirmarApuestas() {
  if (apuestasActuales.length === 0) {
    alert("No hay apuestas para confirmar")
    return
  }

  const totalApuestas = apuestasActuales.reduce((sum, a) => sum + a.monto, 0)
  const usuario = JSON.parse(localStorage.getItem("usuarioActual"))

  if (totalApuestas > usuario.saldo) {
    alert("No tienes suficiente saldo para estas apuestas")
    return
  }

  alert(`Apuestas confirmadas por un total de $${totalApuestas.toFixed(2)}`)
  juegoEnCurso = true
  cambiarEstadoJuego("Apuestas confirmadas")
}

//Girar- logica de las apuestas
async function girarRuleta() {
  if (apuestasActuales.length === 0) {
    alert("Debes hacer al menos una apuesta antes de girar")
    return
  }

  if (!juegoEnCurso) {
    alert("Debes confirmar tus apuestas primero")
    return
  }

  const totalApuestas = apuestasActuales.reduce((sum, a) => sum + a.monto, 0)
  const usuario = JSON.parse(localStorage.getItem("usuarioActual"))

  try {
    const token = localStorage.getItem("token")

    // Registrar la apuesta en el servidor
    const response = await fetch(`${API_URL}/transacciones.php`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tipo: "apuesta",
        monto: totalApuestas,
        metodo: "ruleta",
        descripcion: `Apuesta en ruleta - ${apuestasActuales.length} apuesta(s)`,
      }),
    })

    const data = await response.json()

    if (!data.success) {
      alert(data.message || "Error al procesar apuesta")
      return
    }

    // Actualizar saldo local
    usuario.saldo = data.nuevoSaldo
    localStorage.setItem("usuarioActual", JSON.stringify(usuario))
    actualizarSaldoDisplay(usuario.saldo)

    cambiarEstadoJuego("Girando...")

    // Simular giro de ruleta
    setTimeout(async () => {
      const numeroGanador = Math.floor(Math.random() * 37)
      mostrarResultado(numeroGanador)
      await procesarResultado(numeroGanador, usuario)
    }, 3000)
  } catch (error) {
    console.error("Error:", error)
    alert("Error de conexión con el servidor")
  }
}

//Procesa resultado y registra ganancia
async function procesarResultado(numeroGanador, usuario) {
  let gananciaTotal = 0
  const resultados = []

  apuestasActuales.forEach((apuesta) => {
    const ganancia = calcularGanancia(apuesta, numeroGanador)
    gananciaTotal += ganancia

    resultados.push({
      tipo: obtenerNombreApuesta(apuesta),
      monto: apuesta.monto,
      ganancia: ganancia,
    })
  })

  // Registrar si hubo ganancia
  if (gananciaTotal > 0) {
    try {
      const token = localStorage.getItem("token")

      const response = await fetch(`${API_URL}/transacciones.php`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tipo: "ganancia",
          monto: gananciaTotal,
          metodo: "ruleta",
          descripcion: `Ganancia en ruleta - Número ${numeroGanador}`,
        }),
      })

      const data = await response.json()

      if (data.success) {
        usuario.saldo = data.nuevoSaldo
        localStorage.setItem("usuarioActual", JSON.stringify(usuario))
        actualizarSaldoDisplay(usuario.saldo)
      }
    } catch (error) {
      console.error("Error:", error)
    }
  } else {
    // Si no hubo ganancia, solo actualizar el saldo desde el servidor
    await cargarSaldoActual()
  }

  // Actualizar historial
  agregarNumeroHistorial(numeroGanador)
  agregarApuestasHistorial(resultados)

  // Mostrar resultado
  const mensaje = gananciaTotal > 0 ? `¡Felicidades! Ganaste $${gananciaTotal.toFixed(2)}` : "No hubo suerte esta vez"

  alert(`Número ganador: ${numeroGanador}\n${mensaje}\nSaldo actual: $${usuario.saldo.toFixed(2)}`)

  // Reiniciar juego
  apuestasActuales = []
  juegoEnCurso = false
  iniciarTemporizador()
  cambiarEstadoJuego("Recibiendo Apuestas")
}

//Calculo de ganancias y colores
function calcularGanancia(apuesta, numeroGanador) {
  const colorGanador = getColorNumero(numeroGanador)

  switch (apuesta.tipo) {
    case "numero":
      return apuesta.numero === numeroGanador ? apuesta.monto * 36 : 0

    case "rojo":
      return colorGanador === "rojo" ? apuesta.monto * 2 : 0

    case "negro":
      return colorGanador === "negro" ? apuesta.monto * 2 : 0

    case "par":
      return numeroGanador !== 0 && numeroGanador % 2 === 0 ? apuesta.monto * 2 : 0

    case "impar":
      return numeroGanador !== 0 && numeroGanador % 2 === 1 ? apuesta.monto * 2 : 0

    case "bajo":
      return numeroGanador >= 1 && numeroGanador <= 18 ? apuesta.monto * 2 : 0

    case "alto":
      return numeroGanador >= 19 && numeroGanador <= 36 ? apuesta.monto * 2 : 0

    case "docena1":
      return numeroGanador >= 1 && numeroGanador <= 12 ? apuesta.monto * 3 : 0

    case "docena2":
      return numeroGanador >= 13 && numeroGanador <= 24 ? apuesta.monto * 3 : 0

    case "docena3":
      return numeroGanador >= 25 && numeroGanador <= 36 ? apuesta.monto * 3 : 0

    case "columna1":
      return numeroGanador % 3 === 1 ? apuesta.monto * 3 : 0

    case "columna2":
      return numeroGanador % 3 === 2 ? apuesta.monto * 3 : 0

    case "columna3":
      return numeroGanador !== 0 && numeroGanador % 3 === 0 ? apuesta.monto * 3 : 0

    default:
      return 0
  }
}

//Colores
function getColorNumero(numero) {
  if (numero === 0) return "verde"
  if (NUMEROS_ROJOS.includes(numero)) return "rojo"
  if (NUMEROS_NEGROS.includes(numero)) return "negro"
  return "verde"
}

function obtenerNombreApuesta(apuesta) {
  if (apuesta.tipo === "numero") return `Número ${apuesta.numero}`

  const nombres = {
    red: "Rojo",
    black: "Negro",
    even: "Par",
    odd: "Impar",
    low: "1-18",
    high: "19-36",
    dozen1: "1ª Docena",
    dozen2: "2ª Docena",
    dozen3: "3ª Docena",
    column1: "1ª Columna",
    column2: "2ª Columna",
    column3: "3ª Columna",
  }

  return nombres[apuesta.tipo] || apuesta.tipo
}

function mostrarResultado(numero) {
  const color = getColorNumero(numero)
  console.log(`Número ganador: ${numero} (${color})`)
}

//Historial de numeros y apuestas
function agregarNumeroHistorial(numero) {
  const historial = document.querySelector(".numbers-history")
  if (!historial) return

  const color = getColorNumero(numero)
  const numeroDiv = document.createElement("div")
  numeroDiv.className = `number-result ${color}`
  numeroDiv.textContent = numero

  historial.insertBefore(numeroDiv, historial.firstChild)

  // Mantener solo los últimos 5
  while (historial.children.length > 5) {
    historial.removeChild(historial.lastChild)
  }
}
//Apuesta al historial
function agregarApuestasHistorial(resultados) {
  const historial = document.querySelector(".bets-history")
  if (!historial) return

  resultados.forEach((resultado) => {
    const betDiv = document.createElement("div")
    betDiv.className = "bet-item"

    const ganancia = resultado.ganancia - resultado.monto
    const resultClass = ganancia > 0 ? "win" : "loss"
    const signo = ganancia > 0 ? "+" : ""

    betDiv.innerHTML = `
            <span class="bet-type">${resultado.tipo}</span>
            <span class="bet-amount">$${resultado.monto.toFixed(2)}</span>
            <span class="bet-result ${resultClass}">${signo}$${ganancia.toFixed(2)}</span>
        `

    historial.insertBefore(betDiv, historial.firstChild)
  })

  // Mantener solo las últimas 5
  while (historial.children.length > 5) {
    historial.removeChild(historial.lastChild)
  }
}

//Temporizador y estado
function iniciarTemporizador() {
  if (intervaloTimer) clearInterval(intervaloTimer)

  tiempoRestante = 30
  actualizarTemporizador()

  intervaloTimer = setInterval(() => {
    tiempoRestante--
    actualizarTemporizador()

    if (tiempoRestante <= 0) {
      clearInterval(intervaloTimer)
      tiempoRestante = 30
    }
  }, 1000)
}

function actualizarTemporizador() {
  const timerElement = document.querySelector(".timer")
  if (timerElement) {
    const minutos = Math.floor(tiempoRestante / 60)
    const segundos = tiempoRestante % 60
    timerElement.textContent = `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`
  }
}

function cambiarEstadoJuego(estado) {
  const statusText = document.querySelector(".status-text")
  if (statusText) {
    statusText.textContent = estado
  }
}

function actualizarSaldoDisplay(saldo) {
  const balanceElements = document.querySelectorAll(".balance-amount")
  balanceElements.forEach((elem) => {
    elem.textContent = `$${Number(saldo).toFixed(2)}`
  })
}

function actualizarUsuario(usuario) {
  const usuarios = JSON.parse(localStorage.getItem("usuarios")) || []
  const userIndex = usuarios.findIndex((u) => u.id === usuario.id)

  if (userIndex !== -1) {
    usuarios[userIndex] = usuario
    localStorage.setItem("usuarios", JSON.stringify(usuarios))
  }

  localStorage.setItem("usuarioActual", JSON.stringify(usuario))
  actualizarSaldoDisplay(usuario.saldo)
}

function registrarTransaccionJuego(userId, transaccion) {
  const transacciones = JSON.parse(localStorage.getItem("transacciones")) || {}

  if (!transacciones[userId]) {
    transacciones[userId] = []
  }

  transacciones[userId].push({
    id: Date.now(),
    fecha: new Date().toISOString(),
    tipo: transaccion.tipo,
    descripcion: transaccion.descripcion,
    monto: transaccion.monto,
    saldoResultante: transaccion.saldoResultante,
    estado: "Completado",
  })

  localStorage.setItem("transacciones", JSON.stringify(transacciones))
}

function cargarHistorial() {
  // Cargar números ganadores previos si existen
  const historialNumeros = JSON.parse(localStorage.getItem("historialNumeros")) || []
  // Esta función se puede expandir para mostrar historial previo
}
