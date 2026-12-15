CREATE DATABASE IF NOT EXISTS servis_ariza_tespit;

USE servis_ariza_tespit;

-- 1. Kullanıcılar
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'employee', 'customer') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Müşteriler
CREATE TABLE customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 3. Çalışanlar
CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    job_title ENUM(
        'technician',
        'service_advisor',
        'mechanic',
        'body_paint'
    ) NOT NULL,
    phone VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 4. Araçlar
CREATE TABLE vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    plate VARCHAR(15) NOT NULL UNIQUE,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    model_year YEAR,
    chassis_number VARCHAR(50) UNIQUE,
    mileage INT NOT NULL DEFAULT 0 CHECK (mileage >= 0),
    fuel_type VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- 5. Servis talepleri
CREATE TABLE service_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    customer_id INT NOT NULL,
    description TEXT NOT NULL,
    status ENUM(
        'pending',
        'accepted',
        'rejected'
    ) DEFAULT 'pending',
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- 6. İş emirleri
CREATE TABLE work_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    service_request_id INT UNIQUE,
    technician_id INT,
    complaint TEXT,
    status VARCHAR(30) DEFAULT 'accepted',
    entry_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion_date DATETIME,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
   FOREIGN KEY (technician_id) REFERENCES employees(id)
);

-- 7. Arıza tespitleri
CREATE TABLE diagnostics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    employee_id INT NOT NULL,
    fault_description TEXT NOT NULL,
    severity ENUM('low', 'medium', 'high'),
    diagnosis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 8. Servis işlemleri
CREATE TABLE service_operations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    employee_id INT NOT NULL,
    operation_name VARCHAR(100) NOT NULL,
    description TEXT,
    labor_cost DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(30) DEFAULT 'pending',
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 9. Fiyat teklifleri
CREATE TABLE estimates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    total_labor_cost DECIMAL(10,2) DEFAULT 0,
    total_parts_cost DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) DEFAULT 0,
    status ENUM(
        'pending',
        'approved',
        'rejected'
    ) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
);

-- 10. Yedek parçalar
CREATE TABLE parts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    part_name VARCHAR(100) NOT NULL,
    part_code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    purchase_price DECIMAL(10,2) DEFAULT 0,
    sale_price DECIMAL(10,2) DEFAULT 0,
    stock_quantity INT DEFAULT 0,
    minimum_stock INT DEFAULT 0
);

-- 11. İş emirlerinde kullanılan parçalar
CREATE TABLE work_order_parts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    part_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (part_id) REFERENCES parts(id)
);

-- 12. Stok hareketleri
CREATE TABLE inventory_movements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    part_id INT NOT NULL,
    movement_type ENUM('in', 'out') NOT NULL,
    quantity INT NOT NULL,
    description TEXT,
    movement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (part_id) REFERENCES parts(id)
);

-- 13. Ödemeler
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM(
        'cash',
        'credit_card',
        'bank_transfer'
    ) NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'completed', 'refunded')
        DEFAULT 'completed',
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
);

-- 14. İş emri durum geçmişi
CREATE TABLE work_order_status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    changed_by INT,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    change_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (changed_by) REFERENCES users(id)
);

-- 15. İş emri fotoğrafları
CREATE TABLE work_order_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    work_order_id INT NOT NULL,
    uploaded_by INT,
    image_path VARCHAR(255) NOT NULL,
    image_type ENUM(
        'before',
        'during',
        'after'
    ) NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
);