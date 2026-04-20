-- Run this in MariaDB to set up the database

CREATE DATABASE IF NOT EXISTS ott_db;
USE ott_db;

-- Users Table
CREATE TABLE User (
  user_id   INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(100) NOT NULL,
  email     VARCHAR(100) UNIQUE NOT NULL,
  phone     VARCHAR(15),
  join_date DATE NOT NULL
);

-- Plans Table
CREATE TABLE Plan (
  plan_id       INT AUTO_INCREMENT PRIMARY KEY,
  plan_name     VARCHAR(50) NOT NULL,
  price         DECIMAL(8,2) NOT NULL,
  duration_days INT NOT NULL,
  max_screens   INT NOT NULL,
  quality       VARCHAR(20) CHECK (quality IN ('SD','HD','Full HD','4K'))
);

-- Subscriptions Table
CREATE TABLE Subscription (
  sub_id     INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  plan_id    INT NOT NULL,
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  status     VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active','Expired','Cancelled')),
  FOREIGN KEY (user_id) REFERENCES User(user_id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES Plan(plan_id) ON DELETE CASCADE
);

-- Content Table
CREATE TABLE Content (
  content_id   INT AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(150) NOT NULL,
  type         VARCHAR(20) CHECK (type IN ('Movie','Series','Documentary','Short')),
  genre        VARCHAR(50),
  language     VARCHAR(30),
  release_year YEAR
);

-- Watch History Table
CREATE TABLE WatchHistory (
  watch_id       INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  content_id     INT NOT NULL,
  watched_on     DATE NOT NULL,
  watch_duration INT COMMENT 'Duration in minutes',
  FOREIGN KEY (user_id)    REFERENCES User(user_id)    ON DELETE CASCADE,
  FOREIGN KEY (content_id) REFERENCES Content(content_id) ON DELETE CASCADE
);

-- Payments Table
CREATE TABLE Payment (
  payment_id   INT AUTO_INCREMENT PRIMARY KEY,
  sub_id       INT NOT NULL,
  amount       DECIMAL(8,2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_mode VARCHAR(30) CHECK (payment_mode IN ('UPI','Credit Card','Debit Card','Net Banking','Wallet')),
  FOREIGN KEY (sub_id) REFERENCES Subscription(sub_id) ON DELETE CASCADE
);

-- ─── TRIGGER: Auto expire subscription ───────────────────────
DELIMITER //
CREATE TRIGGER check_subscription_expiry
BEFORE UPDATE ON Subscription
FOR EACH ROW
BEGIN
  IF NEW.end_date < CURDATE() THEN
    SET NEW.status = 'Expired';
  END IF;
END;
//
DELIMITER ;

-- ─── STORED PROCEDURE: Renew subscription ────────────────────
DELIMITER //
CREATE PROCEDURE RenewSubscription(IN p_sub_id INT)
BEGIN
  UPDATE Subscription s
  JOIN Plan p ON s.plan_id = p.plan_id
  SET s.start_date = CURDATE(),
      s.end_date   = DATE_ADD(CURDATE(), INTERVAL p.duration_days DAY),
      s.status     = 'Active'
  WHERE s.sub_id = p_sub_id;
END;
//
DELIMITER ;

-- ─── VIEW: Active subscribers ────────────────────────────────
CREATE VIEW ActiveSubscribers AS
SELECT u.name, u.email, p.plan_name, s.end_date
FROM Subscription s
JOIN User u ON s.user_id = u.user_id
JOIN Plan p ON s.plan_id = p.plan_id
WHERE s.status = 'Active';

-- ─── SAMPLE DATA ─────────────────────────────────────────────
INSERT INTO Plan (plan_name, price, duration_days, max_screens, quality) VALUES
('Basic',    149.00, 30, 1, 'SD'),
('Standard', 299.00, 30, 2, 'Full HD'),
('Premium',  499.00, 30, 4, '4K');

INSERT INTO User (name, email, phone, join_date) VALUES
('Arjun Kumar',  'arjun@email.com',  '9876543210', CURDATE()),
('Priya Sharma', 'priya@email.com',  '9876543211', CURDATE()),
('Rahul Singh',  'rahul@email.com',  '9876543212', CURDATE());

INSERT INTO Content (title, type, genre, language, release_year) VALUES
('Mirzapur',      'Series',      'Crime',   'Hindi',   2018),
('KGF Chapter 2', 'Movie',       'Action',  'Kannada', 2022),
('Scam 1992',     'Series',      'Drama',   'Hindi',   2020),
('RRR',           'Movie',       'Action',  'Telugu',  2022),
('The Family Man', 'Series',     'Thriller','Hindi',   2019);