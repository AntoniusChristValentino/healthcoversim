-- Optional demo data (node db.js --seed). Row 1 is the Section 7 worked example:
-- expected monthly $472, yearly before discount $5,664, yearly after 5% discount $5,380.80
INSERT INTO quotes (customer_name, cover_type, applicant1_age, applicant1_cover_history,
  applicant2_age, applicant2_cover_history, hospital_cover, extras_cover, payment_frequency, annual_discount, notes)
VALUES
 ('Worked Example (Family)', 'Family', 40, 'No', 35, 'Yes', 'Silver', 'Standard', 'Yearly', 5, 'Assignment Section 7 example'),
 ('Sam Single', 'Single', 28, 'No', NULL, NULL, 'Gold', 'None', 'Monthly', 0, 'Age 30 or under: no LHC loading'),
 ('Unsure Couple', 'Couple', 45, 'Not sure', 52, 'No', 'Bronze', 'Basic', 'Monthly', 0, NULL);
