-- Ecobank, proposé par l'application ZenFamili d'origine (« Et d'autres services (Visa, Ecobank, etc.) ») :
-- le client confirme le paiement dans l'application Ecobank Mobile liée à son numéro. Simulé comme les autres.
ALTER TABLE payment DROP CONSTRAINT IF EXISTS payment_provider_check;
ALTER TABLE payment ADD CONSTRAINT payment_provider_check CHECK (provider IN ('MOOV', 'MIXX', 'CORIS', 'VISA', 'ECOBANK'));
