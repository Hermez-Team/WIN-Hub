-- =============================================================================
-- WIN-Hub Idempotent Baseline Catalog Seed (Flyway V2)
-- Populates baseline spaces, subscription plans, supplier, inventory, and sample
-- events ONLY if each table is empty (safe on existing databases).
-- Pricing matches SRS v1.0 Section 4.3 (15/40/65, 30, 90 EGP; 450/650/900 EGP).
-- =============================================================================

IF NOT EXISTS (SELECT 1 FROM dbo.SPACES)
BEGIN
    INSERT INTO dbo.SPACES (space_name, space_type, capacity, hourly_rate, bundle_3hr_rate, bundle_6hr_rate, status)
    VALUES
        (N'Shared Seating Area',  N'SHARED_SEAT',  20, 15.00, 40.00, 65.00, N'available'),
        (N'Privacy Study Pods',   N'PRIVACY_POD',   6, 30.00, NULL,  NULL,  N'available'),
        (N'Meeting & Project Rooms', N'MEETING_ROOM', 2, 90.00, NULL, NULL, N'available');
END;

IF NOT EXISTS (SELECT 1 FROM dbo.SUBSCRIPTION_PLANS)
BEGIN
    INSERT INTO dbo.SUBSCRIPTION_PLANS (plan_name, monthly_price, included_seat_hours)
    VALUES
        (N'BRONZE', 450.00, 25),
        (N'SILVER', 650.00, 50),
        (N'GOLD',   900.00, 90);
END;

IF NOT EXISTS (SELECT 1 FROM dbo.SUPPLIERS)
BEGIN
    INSERT INTO dbo.SUPPLIERS (supplier_name, email, phone)
    VALUES
        (N'Sadat City Coffee & Pantry Co.', N'orders@sadatpantry.example.com', N'+201001112233'),
        (N'Delta Office Stationery Supply', N'sales@deltaoffice.example.com',  N'+201004445566');
END;

IF NOT EXISTS (SELECT 1 FROM dbo.INVENTORY_ITEMS)
BEGIN
    DECLARE @pantryId INT = (SELECT TOP 1 supplier_id FROM dbo.SUPPLIERS ORDER BY supplier_id ASC);
    DECLARE @officeId INT = (SELECT TOP 1 supplier_id FROM dbo.SUPPLIERS ORDER BY supplier_id DESC);

    INSERT INTO dbo.INVENTORY_ITEMS (supplier_id, item_name, category, current_quantity, min_threshold, unit_price)
    VALUES
        (@pantryId, N'Espresso Coffee Beans (kg)', N'BEVERAGES',  12,  5, 35.00),
        (@pantryId, N'Bottled Mineral Water',      N'BEVERAGES',  48, 20, 10.00),
        (@pantryId, N'Green & Black Tea Packs',    N'BEVERAGES',  18, 10, 15.00),
        (@pantryId, N'Fresh Croissants & Snacks',  N'FOOD',        8, 10, 25.00),
        (@officeId, N'A4 Notebooks & Sticky Notes',N'STATIONERY', 22,  8, 20.00),
        (@officeId, N'Whiteboard Markers Pack',    N'STATIONERY',  4,  6, 15.00);
END;

IF NOT EXISTS (SELECT 1 FROM dbo.EVENTS)
BEGIN
    INSERT INTO dbo.EVENTS (title, event_date, capacity)
    VALUES
        (N'Spring Boot & Full-Stack Career Workshop', DATEADD(DAY, 7,  SYSUTCDATETIME()), 30),
        (N'Finals Deep-Focus Study Marathon',         DATEADD(DAY, 14, SYSUTCDATETIME()), 40),
        (N'Sadat Founders & Freelancers Networking',  DATEADD(DAY, 21, SYSUTCDATETIME()), 25);
END;
