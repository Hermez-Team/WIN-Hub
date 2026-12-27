-- =============================================================================
-- WIN-Hub Schema Alignment Migration (Flyway V2)
-- Replaces the V1 draft tables with the canonical 10-table SQL Server / Azure SQL schema.
-- Notes:
--   * No CREATE DATABASE / USE statements so this runs cleanly on Azure SQL Database.
--   * Keeps V1__init.sql immutable to preserve Flyway checksum history.
-- =============================================================================

-- Drop V1 tables in reverse foreign-key dependency order
DROP TABLE IF EXISTS dbo.inventory_transactions;
DROP TABLE IF EXISTS dbo.inventory_items;
DROP TABLE IF EXISTS dbo.suppliers;
DROP TABLE IF EXISTS dbo.feedback;
DROP TABLE IF EXISTS dbo.app_settings;
DROP TABLE IF EXISTS dbo.payments;
DROP TABLE IF EXISTS dbo.event_registrations;
DROP TABLE IF EXISTS dbo.events;
DROP TABLE IF EXISTS dbo.check_in_logs;
DROP TABLE IF EXISTS dbo.booking_slots;
DROP TABLE IF EXISTS dbo.bookings;
DROP TABLE IF EXISTS dbo.subscriptions;
DROP TABLE IF EXISTS dbo.subscription_plans;
DROP TABLE IF EXISTS dbo.pricing_rules;
DROP TABLE IF EXISTS dbo.spaces;
DROP TABLE IF EXISTS dbo.users;

-- 1. USERS
CREATE TABLE dbo.USERS (
    user_id            INT IDENTITY(1,1) NOT NULL,
    full_name          NVARCHAR(150)     NOT NULL,
    email              NVARCHAR(150)     NOT NULL,
    phone              NVARCHAR(30)      NULL,
    password_hash      NVARCHAR(255)     NOT NULL,
    role               NVARCHAR(30)      NOT NULL DEFAULT N'member',
    language_pref      NVARCHAR(10)      NOT NULL DEFAULT N'ar',
    university_or_job  NVARCHAR(150)     NULL,
    profile_photo_url  NVARCHAR(500)     NULL,
    qr_code_token      NVARCHAR(255)     NOT NULL,
    is_public          BIT               NOT NULL DEFAULT 0,
    created_at         DATETIME2         NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT PK_USERS PRIMARY KEY (user_id),
    CONSTRAINT UQ_USERS_email UNIQUE (email),
    CONSTRAINT UQ_USERS_qr_code_token UNIQUE (qr_code_token)
);

-- 2. SPACES
CREATE TABLE dbo.SPACES (
    space_id         INT IDENTITY(1,1) NOT NULL,
    space_name       NVARCHAR(120)     NOT NULL,
    space_type       NVARCHAR(50)      NOT NULL,
    capacity         INT               NOT NULL,
    hourly_rate      DECIMAL(10,2)     NOT NULL,
    bundle_3hr_rate  DECIMAL(10,2)     NULL,
    bundle_6hr_rate  DECIMAL(10,2)     NULL,
    status           NVARCHAR(30)      NOT NULL DEFAULT N'available',
    CONSTRAINT PK_SPACES PRIMARY KEY (space_id),
    CONSTRAINT CK_SPACES_capacity CHECK (capacity > 0),
    CONSTRAINT CK_SPACES_hourly_rate CHECK (hourly_rate >= 0)
);

-- 3. BOOKINGS
CREATE TABLE dbo.BOOKINGS (
    booking_id        INT IDENTITY(1,1) NOT NULL,
    user_id           INT               NOT NULL,
    space_id          INT               NOT NULL,
    start_time        DATETIME2         NOT NULL,
    end_time          DATETIME2         NOT NULL,
    total_price       DECIMAL(10,2)     NOT NULL,
    status            NVARCHAR(30)      NOT NULL DEFAULT N'pending',
    entry_qr_token    NVARCHAR(255)     NOT NULL,
    checked_in_at     DATETIME2         NULL,
    checked_out_at    DATETIME2         NULL,
    checkin_method    NVARCHAR(30)      NULL,
    rating            TINYINT           NULL,
    feedback_comment  NVARCHAR(500)     NULL,
    CONSTRAINT PK_BOOKINGS PRIMARY KEY (booking_id),
    CONSTRAINT UQ_BOOKINGS_entry_qr_token UNIQUE (entry_qr_token),
    CONSTRAINT FK_BOOKINGS_USERS FOREIGN KEY (user_id) REFERENCES dbo.USERS(user_id),
    CONSTRAINT FK_BOOKINGS_SPACES FOREIGN KEY (space_id) REFERENCES dbo.SPACES(space_id),
    CONSTRAINT CK_BOOKINGS_times CHECK (end_time > start_time),
    CONSTRAINT CK_BOOKINGS_rating CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
    CONSTRAINT CK_BOOKINGS_total_price CHECK (total_price >= 0)
);

-- 4. SUBSCRIPTION_PLANS
CREATE TABLE dbo.SUBSCRIPTION_PLANS (
    plan_id              INT IDENTITY(1,1) NOT NULL,
    plan_name            NVARCHAR(100)     NOT NULL,
    monthly_price        DECIMAL(10,2)     NOT NULL,
    included_seat_hours  INT               NOT NULL,
    CONSTRAINT PK_SUBSCRIPTION_PLANS PRIMARY KEY (plan_id),
    CONSTRAINT CK_PLANS_price CHECK (monthly_price >= 0),
    CONSTRAINT CK_PLANS_hours CHECK (included_seat_hours >= 0)
);

-- 5. SUBSCRIPTIONS
CREATE TABLE dbo.SUBSCRIPTIONS (
    subscription_id  INT IDENTITY(1,1) NOT NULL,
    user_id          INT               NOT NULL,
    plan_id          INT               NOT NULL,
    start_date       DATE              NOT NULL,
    end_date         DATE              NOT NULL,
    status           NVARCHAR(30)      NOT NULL DEFAULT N'active',
    CONSTRAINT PK_SUBSCRIPTIONS PRIMARY KEY (subscription_id),
    CONSTRAINT FK_SUBSCRIPTIONS_USERS FOREIGN KEY (user_id) REFERENCES dbo.USERS(user_id),
    CONSTRAINT FK_SUBSCRIPTIONS_PLANS FOREIGN KEY (plan_id) REFERENCES dbo.SUBSCRIPTION_PLANS(plan_id),
    CONSTRAINT CK_SUBSCRIPTIONS_dates CHECK (end_date >= start_date)
);

-- 6. PAYMENTS
CREATE TABLE dbo.PAYMENTS (
    payment_id       INT IDENTITY(1,1) NOT NULL,
    subscription_id  INT               NULL,
    booking_id       INT               NULL,
    amount           DECIMAL(10,2)     NOT NULL,
    method           NVARCHAR(30)      NOT NULL,
    status           NVARCHAR(30)      NOT NULL DEFAULT N'completed',
    paid_at          DATETIME2         NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT PK_PAYMENTS PRIMARY KEY (payment_id),
    CONSTRAINT FK_PAYMENTS_SUBSCRIPTIONS FOREIGN KEY (subscription_id) REFERENCES dbo.SUBSCRIPTIONS(subscription_id),
    CONSTRAINT FK_PAYMENTS_BOOKINGS FOREIGN KEY (booking_id) REFERENCES dbo.BOOKINGS(booking_id),
    CONSTRAINT CK_PAYMENTS_amount CHECK (amount >= 0),
    CONSTRAINT CK_PAYMENTS_target CHECK (
        (subscription_id IS NOT NULL AND booking_id IS NULL) OR
        (subscription_id IS NULL AND booking_id IS NOT NULL)
    )
);

-- 7. EVENTS
CREATE TABLE dbo.EVENTS (
    event_id    INT IDENTITY(1,1) NOT NULL,
    title       NVARCHAR(150)     NOT NULL,
    event_date  DATETIME2         NOT NULL,
    capacity    INT               NOT NULL,
    CONSTRAINT PK_EVENTS PRIMARY KEY (event_id),
    CONSTRAINT CK_EVENTS_capacity CHECK (capacity > 0)
);

-- 8. EVENT_REGISTRATIONS
CREATE TABLE dbo.EVENT_REGISTRATIONS (
    registration_id  INT IDENTITY(1,1) NOT NULL,
    user_id          INT               NOT NULL,
    event_id         INT               NOT NULL,
    registered_at    DATETIME2         NOT NULL DEFAULT SYSDATETIME(),
    status           NVARCHAR(30)      NOT NULL DEFAULT N'registered',
    CONSTRAINT PK_EVENT_REGISTRATIONS PRIMARY KEY (registration_id),
    CONSTRAINT FK_EVENT_REG_USERS FOREIGN KEY (user_id) REFERENCES dbo.USERS(user_id),
    CONSTRAINT FK_EVENT_REG_EVENTS FOREIGN KEY (event_id) REFERENCES dbo.EVENTS(event_id),
    CONSTRAINT UQ_EVENT_REG_user_event UNIQUE (user_id, event_id)
);

-- 9. SUPPLIERS
CREATE TABLE dbo.SUPPLIERS (
    supplier_id    INT IDENTITY(1,1) NOT NULL,
    supplier_name  NVARCHAR(150)     NOT NULL,
    email          NVARCHAR(150)     NULL,
    phone          NVARCHAR(30)      NULL,
    CONSTRAINT PK_SUPPLIERS PRIMARY KEY (supplier_id)
);

-- 10. INVENTORY_ITEMS
CREATE TABLE dbo.INVENTORY_ITEMS (
    item_id           INT IDENTITY(1,1) NOT NULL,
    supplier_id       INT               NOT NULL,
    item_name         NVARCHAR(150)     NOT NULL,
    category          NVARCHAR(80)      NOT NULL,
    current_quantity  INT               NOT NULL DEFAULT 0,
    min_threshold     INT               NOT NULL DEFAULT 0,
    unit_price        DECIMAL(10,2)     NOT NULL,
    CONSTRAINT PK_INVENTORY_ITEMS PRIMARY KEY (item_id),
    CONSTRAINT FK_INVENTORY_SUPPLIERS FOREIGN KEY (supplier_id) REFERENCES dbo.SUPPLIERS(supplier_id),
    CONSTRAINT CK_INVENTORY_qty CHECK (current_quantity >= 0),
    CONSTRAINT CK_INVENTORY_threshold CHECK (min_threshold >= 0),
    CONSTRAINT CK_INVENTORY_price CHECK (unit_price >= 0)
);
