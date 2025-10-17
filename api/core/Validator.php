<?php
// ============================================
// core/Validator.php
// Input validation helper
// ============================================

class Validator
{
    /**
     * @var array
     */
    private $errors = [];
    /**
     * @var mixed
     */
    private $data;

    /**
     * @param $data
     */
    public function __construct($data)
    {
        $this->data = $data;
    }

    /**
     * @param $field
     * @param $message
     * @return mixed
     */
    public function required($field, $message = null)
    {
        if (!isset($this->data[$field]) || trim($this->data[$field]) === '') {
            $this->errors[$field][] = $message ?? 'กรุณากรอก'.$field;
        }
        return $this;
    }

    /**
     * @param $field
     * @param $message
     * @return mixed
     */
    public function email($field, $message = null)
    {
        if (isset($this->data[$field]) && !filter_var($this->data[$field], FILTER_VALIDATE_EMAIL)) {
            $this->errors[$field][] = $message ?? 'รูปแบบอีเมลไม่ถูกต้อง';
        }
        return $this;
    }

    /**
     * @param $field
     * @param $message
     * @return mixed
     */
    public function numeric($field, $message = null)
    {
        if (isset($this->data[$field]) && !is_numeric($this->data[$field])) {
            $this->errors[$field][] = $message ?? 'ต้องเป็นตัวเลขเท่านั้น';
        }
        return $this;
    }

    /**
     * @param $field
     * @param $min
     * @param $message
     */
    public function min($field, $min, $message = null)
    {
        if (isset($this->data[$field]) && strlen($this->data[$field]) < $min) {
            $this->errors[$field][] = $message ?? "ต้องมีความยาวอย่างน้อย {$min} ตัวอักษร";
        }
        return $this;
    }

    /**
     * @param $field
     * @param $max
     * @param $message
     */
    public function max($field, $max, $message = null)
    {
        if (isset($this->data[$field]) && strlen($this->data[$field]) > $max) {
            $this->errors[$field][] = $message ?? "ต้องมีความยาวไม่เกิน {$max} ตัวอักษร";
        }
        return $this;
    }

    /**
     * @param $field
     * @param $message
     * @return mixed
     */
    public function date($field, $message = null)
    {
        if (isset($this->data[$field])) {
            $d = DateTime::createFromFormat('Y-m-d', $this->data[$field]);
            if (!$d || $d->format('Y-m-d') !== $this->data[$field]) {
                $this->errors[$field][] = $message ?? 'รูปแบบวันที่ไม่ถูกต้อง (YYYY-MM-DD)';
            }
        }
        return $this;
    }

    /**
     * @param $field
     * @param $array
     * @param $message
     * @return mixed
     */
    public function in($field, $array, $message = null)
    {
        if (isset($this->data[$field]) && !in_array($this->data[$field], $array)) {
            $this->errors[$field][] = $message ?? 'ค่าไม่ถูกต้อง';
        }
        return $this;
    }

    public function fails()
    {
        return !empty($this->errors);
    }

    /**
     * @return mixed
     */
    public function errors()
    {
        return $this->errors;
    }
}
