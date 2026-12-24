-- =============================================================================
-- WIN-Hub Initial Schema (Flyway V1)
-- Target: SQL Server (local SSMS) & Azure SQL Database (database name: winhub)
-- Notes:
--   * No USE / CREATE DATABASE / local .mdf paths so this runs cleanly on Azure SQL.
--   * Uses UTC timestamps (SYSUTCDATETIME()) across all tables.
--   * Covers SRS modules 1-10 + NFR-01 (indexes), NFR-02 (PDPL/audit), NFR-05 (AR/EN).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Users, Authentication & Member Profiles (FR-101, FR-102, FR-103, FR-502, NFR-02, NFR-05)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    special_id      VARCHAR(30)   NOT NULL UNIQUE,
    qr_code_token   NVARCHAR(255) NOT NULL UNIQUE,
    full_name       NVARCHAR(150) NOT NULL,
    email           NVARCHAR(160) NOT NULL UNIQUE,
    phone           VARCHAR(20)   NOT NULL UNIQUE,
    password_hash   VARCHAR(255)  NOT NULL,
    role            VARCHAR(10)   NOT NULL DEFAULT 'MEMBER'
                        CHECK (role IN ('MEMBER', 'STAFF', 'ADMIN')),
    job             NVARCHAR(150) NULL,
    hobbies         NVARCHAR(500) NULL,
    picture_url     NVARCHAR(500) NULL,
    social_link     NVARCHAR(500) NULL,
    is_public       BIT           NOT NULL DEFAULT 0,
    show_hobbies    BIT           NOT NULL DEFAULT 0,
    show_picture    BIT           NOT NULL DEFAULT 0,
    show_social     BIT           NOT NULL DEFAULT 0,
    is_verified     BIT           NOT NULL DEFAULT 0,
    verified_at     DATETIME2     NULL,
    is_active       BIT           NOT NULL DEFAULT 1,
    language        VARCHAR(2)    NOT NULL DEFAULT 'ar'
                        CHECK (language IN ('ar', 'en')),
    consent_at      DATETIME2     NOT NULL,
    deleted_at      DATETIME2     NULL,
    created_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- -----------------------------------------------------------------------------
-- 2. Spaces & Dynamic Pricing (Module 3, FR-203, NFR-05)
-- -----------------------------------------------------------------------------
CREATE TABLE spaces (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    name            NVARCHAR(120) NOT NULL UNIQUE,
    name_ar         NVARCHAR(120) NULL,
    type            VARCHAR(20)   NOT NULL
                        CHECK (type IN ('SHARED_SEAT', 'PRIVACY_POD', 'ROOM')),
    capacity        INT           NOT NULL CHECK (capacity > 0),
    hourly_rate     DECIMAL(10,2) NOT NULL CHECK (hourly_rate >= 0),
    bundle_3hr_rate DECIMAL(10,2) NULL CHECK (bundle_3hr_rate IS NULL OR bundle_3hr_rate >= 0),
    bundle_6hr_rate DECIMAL(10,2) NULL CHECK (bundle_6hr_rate IS NULL OR bundle_6hr_rate >= 0),
    status          VARCHAR(20)   NOT NULL DEFAULT 'AVAILABLE'
                        CHECK (status IN ('AVAILABLE', 'MAINTENANCE', 'INACTIVE')),
    is_active       BIT           NOT NULL DEFAULT 1,
    created_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE pricing_rules (
    id               BIGINT IDENTITY(1,1) PRIMARY KEY,
    name             NVARCHAR(120) NOT NULL,
    space_type       VARCHAR(20)   NULL
                         CHECK (space_type IS NULL OR space_type IN ('SHARED_SEAT', 'PRIVACY_POD', 'ROOM')),
    day_of_week      TINYINT       NULL CHECK (day_of_week IS NULL OR day_of_week BETWEEN 1 AND 7),
    start_hour       TINYINT       NULL CHECK (start_hour IS NULL OR start_hour BETWEEN 0 AND 23),
    end_hour         TINYINT       NULL CHECK (end_hour IS NULL OR end_hour BETWEEN 1 AND 24),
    min_hours        INT           NULL CHECK (min_hours IS NULL OR min_hours > 0),
    multiplier       DECIMAL(5,2)  NOT NULL DEFAULT 1.00 CHECK (multiplier > 0),
    discount_percent DECIMAL(5,2)  NOT NULL DEFAULT 0.00 CHECK (discount_percent BETWEEN 0 AND 100),
    valid_from       DATE          NULL,
    valid_to         DATE          NULL,
    is_active        BIT           NOT NULL DEFAULT 1,
    CHECK (end_hour IS NULL OR start_hour IS NULL OR end_hour > start_hour),
    CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from)
);

-- -----------------------------------------------------------------------------
-- 3. Subscriptions & Plans (FR-402)
-- -----------------------------------------------------------------------------
CREATE TABLE subscription_plans (
    id                  BIGINT IDENTITY(1,1) PRIMARY KEY,
    code                VARCHAR(10)   NOT NULL UNIQUE
                            CHECK (code IN ('BRONZE', 'SILVER', 'GOLD')),
    name_en             NVARCHAR(100) NOT NULL,
    name_ar             NVARCHAR(100) NOT NULL,
    monthly_price       DECIMAL(10,2) NOT NULL CHECK (monthly_price >= 0),
    included_seat_hours INT           NOT NULL CHECK (included_seat_hours >= 0),
    included_pod_hours  INT           NOT NULL DEFAULT 0 CHECK (included_pod_hours >= 0),
    discount_percent    DECIMAL(5,2)  NOT NULL DEFAULT 0.00 CHECK (discount_percent BETWEEN 0 AND 100),
    is_active           BIT           NOT NULL DEFAULT 1
);

CREATE TABLE subscriptions (
    id                  BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id             BIGINT      NOT NULL REFERENCES users(id),
    plan_id             BIGINT      NOT NULL REFERENCES subscription_plans(id),
    start_date          DATE        NOT NULL,
    end_date            DATE        NOT NULL,
    remaining_hours     INT         NOT NULL CHECK (remaining_hours >= 0),
    remaining_pod_hours INT         NOT NULL DEFAULT 0 CHECK (remaining_pod_hours >= 0),
    auto_renew          BIT         NOT NULL DEFAULT 0,
    status              VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                            CHECK (status IN ('PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED')),
    created_at          DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at          DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME(),
    CHECK (end_date >= start_date)
);

-- -----------------------------------------------------------------------------
-- 4. Bookings, Double-Booking Prevention & QR Check-In (FR-201..203, FR-301..302)
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
    id                  BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id             BIGINT        NOT NULL REFERENCES users(id),
    space_id            BIGINT        NOT NULL REFERENCES spaces(id),
    subscription_id     BIGINT        NULL REFERENCES subscriptions(id),
    start_time          DATETIME2     NOT NULL,
    end_time            DATETIME2     NOT NULL,
    base_price          DECIMAL(10,2) NOT NULL CHECK (base_price >= 0),
    discount            DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    total_price         DECIMAL(10,2) NOT NULL CHECK (total_price >= 0),
    status              VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                            CHECK (status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
    channel             VARCHAR(10)   NOT NULL DEFAULT 'WEB'
                            CHECK (channel IN ('WEB', 'MOBILE', 'WALK_IN', 'STAFF')),
    hold_expires_at     DATETIME2     NULL,
    entry_qr_token_id   VARCHAR(64)   NULL,
    entry_qr_expires_at DATETIME2     NULL,
    check_in_time       DATETIME2     NULL,
    check_out_time      DATETIME2     NULL,
    check_in_method     VARCHAR(15)   NULL
                            CHECK (check_in_method IS NULL OR check_in_method IN ('QR', 'MANUAL', 'MEMBER_ID')),
    created_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CHECK (end_time > start_time),
    CHECK (check_out_time IS NULL OR check_in_time IS NULL OR check_out_time >= check_in_time)
);

-- One row per booked hour: composite primary key enforces zero double bookings at DB level (FR-202)
CREATE TABLE booking_slots (
    space_id   BIGINT    NOT NULL REFERENCES spaces(id),
    slot_start DATETIME2 NOT NULL,
    booking_id BIGINT    NOT NULL REFERENCES bookings(id),
    PRIMARY KEY (space_id, slot_start)
);

CREATE TABLE check_in_logs (
    id                 BIGINT IDENTITY(1,1) PRIMARY KEY,
    booking_id         BIGINT        NOT NULL REFERENCES bookings(id),
    user_id            BIGINT        NOT NULL REFERENCES users(id),
    scanned_by_user_id BIGINT        NULL REFERENCES users(id),
    action             VARCHAR(20)   NOT NULL
                           CHECK (action IN ('CHECK_IN', 'CHECK_OUT', 'DENIED')),
    method             VARCHAR(15)   NOT NULL
                           CHECK (method IN ('QR', 'MANUAL', 'MEMBER_ID')),
    token_jti          VARCHAR(64)   NULL,
    result_note        NVARCHAR(255) NULL,
    created_at         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- -----------------------------------------------------------------------------
-- 5. Events & Registrations (FR-501, NFR-05)
-- -----------------------------------------------------------------------------
CREATE TABLE events (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    title          NVARCHAR(160)  NOT NULL,
    title_ar       NVARCHAR(160)  NULL,
    description    NVARCHAR(2000) NULL,
    description_ar NVARCHAR(2000) NULL,
    type           VARCHAR(20)    NOT NULL
                       CHECK (type IN ('WORKSHOP', 'NETWORKING', 'TALK', 'STUDY_SESSION', 'OTHER')),
    start_time     DATETIME2      NOT NULL,
    end_time       DATETIME2      NOT NULL,
    capacity       INT            NOT NULL CHECK (capacity > 0),
    fee            DECIMAL(10,2)  NOT NULL DEFAULT 0 CHECK (fee >= 0),
    is_published   BIT            NOT NULL DEFAULT 0,
    created_by     BIGINT         NULL REFERENCES users(id),
    created_at     DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at     DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CHECK (end_time > start_time)
);

CREATE TABLE event_registrations (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    event_id      BIGINT      NOT NULL REFERENCES events(id),
    user_id       BIGINT      NOT NULL REFERENCES users(id),
    registered_at DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME(),
    status        VARCHAR(20) NOT NULL DEFAULT 'REGISTERED'
                      CHECK (status IN ('PENDING', 'REGISTERED', 'ATTENDED', 'CANCELLED', 'NO_SHOW')),
    UNIQUE (event_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 6. Payments (FR-401, FR-402, FR-501)
-- -----------------------------------------------------------------------------
CREATE TABLE payments (
    id                    BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id               BIGINT        NOT NULL REFERENCES users(id),
    booking_id            BIGINT        NULL REFERENCES bookings(id),
    subscription_id       BIGINT        NULL REFERENCES subscriptions(id),
    event_registration_id BIGINT        NULL REFERENCES event_registrations(id),
    amount                DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    currency              VARCHAR(3)    NOT NULL DEFAULT 'EGP',
    method                VARCHAR(20)   NOT NULL
                              CHECK (method IN ('MOBILE_WALLET', 'INSTAPAY', 'FAWRY', 'CASH', 'SUBSCRIPTION')),
    status                VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                              CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED')),
    transaction_ref       VARCHAR(80)   NOT NULL UNIQUE,
    gateway_reference     NVARCHAR(120) NULL,
    recorded_by_user_id   BIGINT        NULL REFERENCES users(id),
    paid_at               DATETIME2     NULL,
    created_at            DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CHECK (
        (CASE WHEN booking_id            IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN subscription_id       IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN event_registration_id IS NOT NULL THEN 1 ELSE 0 END) = 1
    )
);

-- -----------------------------------------------------------------------------
-- 7. Community Settings & Feedback (FR-502)
-- -----------------------------------------------------------------------------
CREATE TABLE app_settings (
    setting_key   VARCHAR(80)    PRIMARY KEY,
    setting_value NVARCHAR(1000) NOT NULL,
    description   NVARCHAR(255)  NULL,
    updated_by    BIGINT         NULL REFERENCES users(id),
    updated_at    DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE feedback (
    id         BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id    BIGINT         NOT NULL REFERENCES users(id),
    booking_id BIGINT         NULL REFERENCES bookings(id),
    type       VARCHAR(20)    NOT NULL
                   CHECK (type IN ('FEEDBACK', 'COMPLAINT', 'SUGGESTION')),
    rating     INT            NULL CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    message    NVARCHAR(1000) NOT NULL,
    reply      NVARCHAR(1000) NULL,
    status     VARCHAR(20)    NOT NULL DEFAULT 'OPEN'
                   CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
    created_at DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);

-- -----------------------------------------------------------------------------
-- 8. Suppliers, Inventory & Stock Transactions (FR-601, NFR-05)
-- -----------------------------------------------------------------------------
CREATE TABLE suppliers (
    id         BIGINT IDENTITY(1,1) PRIMARY KEY,
    name       NVARCHAR(150) NOT NULL UNIQUE,
    email      NVARCHAR(160) NULL,
    phone      VARCHAR(30)   NULL,
    is_active  BIT           NOT NULL DEFAULT 1,
    created_at DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE inventory_items (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    supplier_id   BIGINT        NULL REFERENCES suppliers(id),
    name          NVARCHAR(120) NOT NULL UNIQUE,
    name_ar       NVARCHAR(120) NULL,
    category      VARCHAR(20)   NOT NULL
                      CHECK (category IN ('FOOD', 'BEVERAGE', 'STATIONERY')),
    quantity      INT           NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reorder_level INT           NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    unit_price    DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
    is_active     BIT           NOT NULL DEFAULT 1,
    updated_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE inventory_transactions (
    id                   BIGINT IDENTITY(1,1) PRIMARY KEY,
    item_id              BIGINT        NOT NULL REFERENCES inventory_items(id),
    performed_by_user_id BIGINT        NULL REFERENCES users(id),
    transaction_type     VARCHAR(20)   NOT NULL
                             CHECK (transaction_type IN ('RESTOCK', 'SALE', 'ADJUSTMENT', 'WASTE')),
    quantity_change      INT           NOT NULL CHECK (quantity_change <> 0),
    unit_price           DECIMAL(10,2) NULL CHECK (unit_price IS NULL OR unit_price >= 0),
    notes                NVARCHAR(255) NULL,
    created_at           DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- -----------------------------------------------------------------------------
-- 9. Performance & Analytics Indexes (NFR-01, FR-603)
-- -----------------------------------------------------------------------------
CREATE UNIQUE NONCLUSTERED INDEX UX_bookings_entry_qr_token_id
    ON bookings (entry_qr_token_id)
    WHERE entry_qr_token_id IS NOT NULL;

CREATE INDEX IX_bookings_user_start            ON bookings (user_id, start_time);
CREATE INDEX IX_bookings_space_time            ON bookings (space_id, start_time, end_time);
CREATE INDEX IX_bookings_status_start          ON bookings (status, start_time);
CREATE INDEX IX_booking_slots_booking          ON booking_slots (booking_id);
CREATE INDEX IX_check_in_logs_booking_created  ON check_in_logs (booking_id, created_at);
CREATE INDEX IX_subscriptions_user_status      ON subscriptions (user_id, status, end_date);
CREATE INDEX IX_payments_status_paid_at        ON payments (status, paid_at);
CREATE INDEX IX_payments_user                  ON payments (user_id);
CREATE INDEX IX_events_published_start         ON events (is_published, start_time);
CREATE INDEX IX_event_registrations_event      ON event_registrations (event_id, status);
CREATE INDEX IX_inventory_category_qty         ON inventory_items (category, quantity, reorder_level);
CREATE INDEX IX_inventory_tx_item_created      ON inventory_transactions (item_id, created_at);

-- -----------------------------------------------------------------------------
-- 10. Seed Data (Spaces, Subscription Plans, Default Settings)
-- Note: Prices and hours are baseline placeholders to be confirmed by business rules.
-- -----------------------------------------------------------------------------
INSERT INTO spaces (name, name_ar, type, capacity, hourly_rate, bundle_3hr_rate, bundle_6hr_rate)
SELECT CONCAT('Seat ', n), CONCAT(N'مقعد ', n), 'SHARED_SEAT', 1, 15.00, 40.00, 75.00
FROM (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
             (11),(12),(13),(14),(15),(16),(17),(18),(19),(20)) AS s(n);

INSERT INTO spaces (name, name_ar, type, capacity, hourly_rate, bundle_3hr_rate, bundle_6hr_rate)
SELECT CONCAT('Pod ', n), CONCAT(N'كبسولة ', n), 'PRIVACY_POD', 1, 30.00, 80.00, 150.00
FROM (VALUES (1),(2),(3),(4),(5),(6)) AS p(n);

INSERT INTO spaces (name, name_ar, type, capacity, hourly_rate, bundle_3hr_rate, bundle_6hr_rate)
VALUES
    ('Meeting Room', N'غرفة الاجتماعات', 'ROOM', 8, 90.00, 240.00, 450.00),
    ('Project Room', N'غرفة المشاريع',   'ROOM', 8, 90.00, 240.00, 450.00);

INSERT INTO subscription_plans (code, name_en, name_ar, monthly_price, included_seat_hours, included_pod_hours, discount_percent)
VALUES
    ('BRONZE', 'Bronze', N'برونزية', 300.00, 25, 0,  5.00),
    ('SILVER', 'Silver', N'فضية',    550.00, 50, 5,  10.00),
    ('GOLD',   'Gold',   N'ذهبية',   900.00, 90, 12, 15.00);

INSERT INTO app_settings (setting_key, setting_value, description)
VALUES
    ('whatsapp_community_url', '', N'Direct WhatsApp Community invite URL shown to verified members (FR-502)');
