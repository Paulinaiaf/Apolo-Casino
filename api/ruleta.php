<?php
//Inclusion de la configuracion
require_once 'config.php';

// Verificar autenticación por token
$headers = getallheaders();
$token = isset($headers['Authorization']) ? str_replace('Bearer ', '', $headers['Authorization']) : '';

if (empty($token)) {
    http_response_code(401);
    sendResponse(false, 'Token no proporcionado');
}

//Valida por token en la base de datos
try {
    $pdo = getDBConnection();
    
    // Verificar usuario
    $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE token = ?");
    $stmt->execute([$token]);
    $usuario = $stmt->fetch();
    
    if (!$usuario) {
        http_response_code(401);
        sendResponse(false, 'Token inválido o expirado');
    }
    
    $userId = $usuario['id'];
    
    /// solo permite metodo POST para jugar- Girar ruleta y procesar apuestas
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Lee y valida las apuestas
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!validateRequired(['apuestas'], $data)) {
            sendResponse(false, 'Datos incompletos');
        }
        
        $apuestas = $data['apuestas'];
        
        if (empty($apuestas) || !is_array($apuestas)) {
            sendResponse(false, 'Debes realizar al menos una apuesta');
        }
        
        // Calcular monto total apostado
        $montoTotal = 0;
        foreach ($apuestas as $apuesta) {
            if (!isset($apuesta['tipo']) || !isset($apuesta['monto'])) {
                sendResponse(false, 'Formato de apuesta inválido');
            }
            $montoTotal += floatval($apuesta['monto']);
        }
        
        if ($montoTotal <= 0) {
            sendResponse(false, 'El monto total debe ser mayor a 0');
        }
        
        //Transaccion y bloqueo de saldo
        $pdo->beginTransaction();
        
        try {
            // Obtener saldo actual con bloqueo
            $stmt = $pdo->prepare("SELECT saldo FROM saldos WHERE usuario_id = ? FOR UPDATE");
            $stmt->execute([$userId]);
            $saldoActual = floatval($stmt->fetchColumn() ?? 0);
            
            // Verificar saldo suficiente
            if ($montoTotal > $saldoActual) {
                $pdo->rollBack();
                sendResponse(false, 'Saldo insuficiente. Saldo actual: $' . number_format($saldoActual, 2));
            }
            
            // Generar número ganador (0-36 para ruleta europea)
            $numeroGanador = rand(0, 36);
            $colorGanador = obtenerColor($numeroGanador);
            
            // Descontar apuesta del saldo
            $nuevoSaldo = $saldoActual - $montoTotal;
            $stmt = $pdo->prepare("UPDATE saldos SET saldo = ? WHERE usuario_id = ?");
            $stmt->execute([$nuevoSaldo, $userId]);
            
            // Registrar transacción de apuesta
            $stmt = $pdo->prepare("INSERT INTO transacciones (usuario_id, tipo, monto, descripcion) 
                                  VALUES (?, 'apuesta', ?, ?)");
            $descripcionApuesta = "Apuesta en ruleta - Número ganador: $numeroGanador ($colorGanador)";
            $stmt->execute([$userId, $montoTotal, $descripcionApuesta]);
            
            // Procesar cada apuesta y calcular ganancias por apuesta
            $gananciaTotal = 0;
            $detalleApuestas = [];
            
            foreach ($apuestas as $apuesta) {
                $tipo = $apuesta['tipo'];
                $monto = floatval($apuesta['monto']);
                
                // Calcular si ganó
                $multiplicador = calcularMultiplicador($tipo, $numeroGanador);
                $ganancia = $monto * $multiplicador;
                
                if ($ganancia > 0) {
                    $gananciaTotal += $ganancia;
                }
                
                $detalleApuestas[] = [
                    'tipo' => $tipo,
                    'monto' => $monto,
                    'ganancia' => $ganancia,
                    'resultado' => $ganancia > 0 ? 'ganada' : 'perdida'
                ];
            }
            
            // Si hubo ganancias, actualizar saldo y registrar
            if ($gananciaTotal > 0) {
                $nuevoSaldo += $gananciaTotal;
                $stmt = $pdo->prepare("UPDATE saldos SET saldo = ? WHERE usuario_id = ?");
                $stmt->execute([$nuevoSaldo, $userId]);
                
                $stmt = $pdo->prepare("INSERT INTO transacciones (usuario_id, tipo, monto, descripcion) 
                                      VALUES (?, 'ganancia', ?, ?)");
                $descripcionGanancia = "Ganancia en ruleta - Número: $numeroGanador";
                $stmt->execute([$userId, $gananciaTotal, $descripcionGanancia]);
            }
            
            //Confirmar transaccion y responder
            $pdo->commit();
            
            sendResponse(true, 'Ruleta girada exitosamente', [
                'numeroGanador' => $numeroGanador,
                'colorGanador' => $colorGanador,
                'montoApostado' => $montoTotal,
                'gananciaTotal' => $gananciaTotal,
                'saldoAnterior' => $saldoActual,
                'nuevoSaldo' => $nuevoSaldo,
                'apuestas' => $detalleApuestas
            ]);
            
        } 
        //Manejo de errores en la transaccion
        catch (Exception $e) {
            $pdo->rollBack();
            error_log("Error en ruleta: " . $e->getMessage());
            sendResponse(false, 'Error al procesar el juego');
        }
    }
    
    sendResponse(false, 'Método no permitido');
    
} catch (PDOException $e) {
    error_log("Error en ruleta: " . $e->getMessage());
    sendResponse(false, 'Error al procesar solicitud');
}

// Funcion obtener color
function obtenerColor($numero) {
    if ($numero == 0) return 'verde';
    $rojos = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
    return in_array($numero, $rojos) ? 'rojo' : 'negro';
}
// Funcion calcular Multiplicador 
function calcularMultiplicador($tipo, $numeroGanador) {
    switch ($tipo) {
        case 'rojo':
            return (obtenerColor($numeroGanador) === 'rojo') ? 2 : 0;
        case 'negro':
            return (obtenerColor($numeroGanador) === 'negro') ? 2 : 0;
        case 'par':
            return ($numeroGanador != 0 && $numeroGanador % 2 == 0) ? 2 : 0;
        case 'impar':
            return ($numeroGanador != 0 && $numeroGanador % 2 != 0) ? 2 : 0;
        case 'bajo':
            return ($numeroGanador >= 1 && $numeroGanador <= 18) ? 2 : 0;
        case 'alto':
            return ($numeroGanador >= 19 && $numeroGanador <= 36) ? 2 : 0;
        case 'docena1':
            return ($numeroGanador >= 1 && $numeroGanador <= 12) ? 3 : 0;
        case 'docena2':
            return ($numeroGanador >= 13 && $numeroGanador <= 24) ? 3 : 0;
        case 'docena3':
            return ($numeroGanador >= 25 && $numeroGanador <= 36) ? 3 : 0;
        default:
            // Apuesta directa a número
            if (strpos($tipo, 'numero_') === 0) {
                $numeroApostado = intval(str_replace('numero_', '', $tipo));
                return ($numeroApostado === $numeroGanador) ? 36 : 0;
            }
            return 0;
    }
}
?>
