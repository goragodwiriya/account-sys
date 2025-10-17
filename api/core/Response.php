<?php
// ============================================
// core/Response.php
// Standard API response handler
// ============================================

class Response
{
    /**
     * @param $data
     * @param $status
     */
    public static function json($data, $status = 200)
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    /**
     * @param $data
     * @param null $message
     */
    public static function success($data = null, $message = 'สำเร็จ')
    {
        self::json([
            'success' => true,
            'message' => $message,
            'data' => $data
        ]);
    }

    /**
     * @param $message
     * @param $code
     * @param $errors
     */
    public static function error($message, $code = 400, $errors = null)
    {
        self::json([
            'error' => true,
            'message' => $message,
            'code' => $code,
            'errors' => $errors
        ], $code);
    }

    /**
     * @param $message
     */
    public static function unauthorized($message = 'คุณไม่มีสิทธิ์เข้าถึง')
    {
        self::error($message, 401);
    }

    /**
     * @param $message
     */
    public static function forbidden($message = 'ไม่อนุญาตให้เข้าถึงข้อมูลนี้')
    {
        self::error($message, 403);
    }

    /**
     * @param $message
     */
    public static function notFound($message = 'ไม่พบข้อมูล')
    {
        self::error($message, 404);
    }

    /**
     * @param $errors
     * @param $message
     */
    public static function validationError($errors, $message = 'ข้อมูลไม่ถูกต้อง')
    {
        self::error($message, 422, $errors);
    }

    /**
     * @param $message
     */
    public static function methodNotAllowed($message = 'Method not allowed')
    {
        self::error($message, 405);
    }
}