-- data = the enquiry, encrypted by the website; emptied when the CRM has it. token = the CRM offer, once there is one.
CREATE TABLE IF NOT EXISTS lead (id TEXT PRIMARY KEY, data TEXT, token TEXT, tries INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
