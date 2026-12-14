-- Run once on the eTimeTrackLite SQL Server (SW\SQLEXPRESS_ESSL) as an administrator,
-- e.g. in SQL Server Management Studio. Creates a login that can only READ esslweb2022.
-- Replace the password with a long random value and put it in config.ini [sql] password.

USE [master];
CREATE LOGIN [qmis_reader] WITH PASSWORD = N'CHANGE-ME-to-a-long-random-password', CHECK_POLICY = ON;
GO

USE [esslweb2022];
CREATE USER [qmis_reader] FOR LOGIN [qmis_reader];
ALTER ROLE [db_datareader] ADD MEMBER [qmis_reader];
-- Belt and braces: explicitly deny writes.
ALTER ROLE [db_denydatawriter] ADD MEMBER [qmis_reader];
GO

-- SQL Server 2008/2008 R2 (older eTimeTrackLite installs) use sp_addrolemember instead:
-- EXEC sp_addrolemember N'db_datareader', N'qmis_reader';
-- EXEC sp_addrolemember N'db_denydatawriter', N'qmis_reader';

-- SQL Server Authentication must be enabled ("SQL Server and Windows Authentication mode").
-- eTimeTrackLite already logs in with "sa", so it normally is.
