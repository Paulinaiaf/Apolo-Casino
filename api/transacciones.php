<?php
//Incluye la configuracion 
require_once 'config.php';

//leer los token desde el header
$headers = getallheaders();
$token = isset($headers['Authorization']) ? str_replace('Bearer ', '', $headers['Authorization']) : '';

if (empty($token)) {
    http_response_code(401);
    sendResponse(false, 'Token no proporcionado');
}

//Verifica que el token corresponda a un usuario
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
    
    // GET - Obtener historial de transacciones
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $tipo = isset($_GET['tipo']) ? $_GET['tipo'] : 'todas';
        
        $sql = "SELECT id, tipo, monto, metodo, estado, descripcion, fecha 
                FROM transacciones WHERE usuario_id = ?";
        $params = [$userId];
        
        if ($tipo !== 'todas') {
            $sql .= " AND tipo = ?";
            $params[] = $tipo;
        }
        
        $sql .= " ORDER BY fecha DESC LIMIT 50";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $transacciones = $stmt->fetchAll();
        
        sendResponse(true, 'Transacciones obtenidas', [
            'transacciones' => $transacciones
        ]);
    }
    
    // POST - Crear transacción (depósito o retiro)
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!validateRequired(['tipo', 'monto'], $data)) {
            sendResponse(false, 'Datos incompletos');
        }
        
        $tipo = $data['tipo'];
        $monto = floatval($data['monto']);
        $metodo = isset($data['metodo']) ? $data['metodo'] : 'efectivo';
        
        if (!in_array($tipo, ['deposito', 'retiro'])) {
            sendResponse(false, 'Tipo de transacción inválido');
        }
        
        if ($monto <= 0) {
            sendResponse(false, 'El monto debe ser mayor a 0');
        }
        
        // Manejo de saldo con transaccion
        $pdo->beginTransaction();
        
        try {
            // Obtener saldo actual con bloqueo
            $stmt = $pdo->prepare("SELECT saldo FROM saldos WHERE usuario_id = ? FOR UPDATE");
            $stmt->execute([$userId]);
            $saldoActual = floatval($stmt->fetchColumn() ?? 0);
            
            // Calcular nuevo saldo
            if ($tipo === 'deposito') {
                $nuevoSaldo = $saldoActual + $monto;
            } else { // retiro
                if ($saldoActual < $monto) {
                    $pdo->rollBack();
                    sendResponse(false, 'Saldo insuficiente. Saldo actual: $' . number_format($saldoActual, 2));
                }
                $nuevoSaldo = $saldoActual - $monto;
            }
            
            // Actualizar saldo
            $stmt = $pdo->prepare("UPDATE saldos SET saldo = ? WHERE usuario_id = ?");
            $stmt->execute([$nuevoSaldo, $userId]);
            
            // Registrar transacción
            $descripcion = ($tipo === 'deposito') ? "Depósito de fondos" : "Retiro de fondos";
            if ($metodo) {
                $descripcion .= " - " . ucfirst($metodo);
            }
            
            $stmt = $pdo->prepare("INSERT INTO transacciones (usuario_id, tipo, monto, metodo, estado, descripcion) 
                                  VALUES (?, ?, ?, ?, 'completada', ?)");
            $stmt->execute([$userId, $tipo, $monto, $metodo, $descripcion]);
            
            $pdo->commit();
            
            sendResponse(true, ucfirst($tipo) . ' realizado exitosamente', [
                'saldo_anterior' => $saldoActual,
                'nuevoSaldo' => $nuevoSaldo,
                'monto' => $monto
            ]);
            
        } 
        //Manejo de errores internos
        catch (Exception $e) {
            $pdo->rollBack();
            error_log("Error en transacción: " . $e->getMessage());
            sendResponse(false, 'Error al procesar la transacción');
        }
    }
    
    //Metodos no permitidos
    sendResponse(false, 'Método no permitido');
    
} 
//Manejo de errores generales
catch (PDOException $e) {
    error_log("Error en transacciones: " . $e->getMessage());
    sendResponse(false, 'Error al procesar solicitud');
}
?>
