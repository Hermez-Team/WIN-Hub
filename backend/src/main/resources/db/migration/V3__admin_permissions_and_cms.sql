-- =============================================================================
-- WIN-Hub V3 Migration: Staff Granular Permissions, Member Extended Profile,
-- Event Media/CMS Fields, and Site Settings (Landing CMS + WhatsApp Link)
-- =============================================================================

-- 1. USERS: Extend profile_photo_url to NVARCHAR(MAX) and add staff_permissions, bio, hobbies, social_links
IF COL_LENGTH('dbo.USERS', 'profile_photo_url') IS NOT NULL
BEGIN
    ALTER TABLE dbo.USERS ALTER COLUMN profile_photo_url NVARCHAR(MAX) NULL;
END;

IF COL_LENGTH('dbo.USERS', 'staff_permissions') IS NULL
BEGIN
    ALTER TABLE dbo.USERS ADD staff_permissions NVARCHAR(1000) NULL;
END;

IF COL_LENGTH('dbo.USERS', 'bio') IS NULL
BEGIN
    ALTER TABLE dbo.USERS ADD bio NVARCHAR(500) NULL;
END;

IF COL_LENGTH('dbo.USERS', 'hobbies') IS NULL
BEGIN
    ALTER TABLE dbo.USERS ADD hobbies NVARCHAR(1000) NULL;
END;

IF COL_LENGTH('dbo.USERS', 'social_links') IS NULL
BEGIN
    ALTER TABLE dbo.USERS ADD social_links NVARCHAR(1000) NULL;
END;

-- 2. EVENTS: Add CMS fields (category, description_ar/en, image_url, price_egp)
IF COL_LENGTH('dbo.EVENTS', 'category') IS NULL
BEGIN
    ALTER TABLE dbo.EVENTS ADD category NVARCHAR(50) NULL;
END;

IF COL_LENGTH('dbo.EVENTS', 'description_ar') IS NULL
BEGIN
    ALTER TABLE dbo.EVENTS ADD description_ar NVARCHAR(1000) NULL;
END;

IF COL_LENGTH('dbo.EVENTS', 'description_en') IS NULL
BEGIN
    ALTER TABLE dbo.EVENTS ADD description_en NVARCHAR(1000) NULL;
END;

IF COL_LENGTH('dbo.EVENTS', 'image_url') IS NULL
BEGIN
    ALTER TABLE dbo.EVENTS ADD image_url NVARCHAR(MAX) NULL;
END;

IF COL_LENGTH('dbo.EVENTS', 'price_egp') IS NULL
BEGIN
    ALTER TABLE dbo.EVENTS ADD price_egp DECIMAL(10,2) NULL;
END;

-- 3. SITE_SETTINGS: Key-value store for Landing Page CMS & WhatsApp Community Link (FR-502)
IF OBJECT_ID('dbo.SITE_SETTINGS', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SITE_SETTINGS (
        setting_key    NVARCHAR(100) NOT NULL,
        setting_value  NVARCHAR(MAX) NOT NULL,
        updated_at     DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT PK_SITE_SETTINGS PRIMARY KEY (setting_key)
    );
END;
