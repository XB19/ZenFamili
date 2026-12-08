-- Nouveaux moyens de paiement de l'application (refonte du 8 décembre 2026) : Coris Money et carte bancaire
-- (Visa / Mastercard), à côté de Mixx by Yas et Moov Money (Flooz). Tous simulés tant que l'agrégateur n'est pas branché.
ALTER TABLE payment DROP CONSTRAINT IF EXISTS payment_provider_check;
ALTER TABLE payment ADD CONSTRAINT payment_provider_check CHECK (provider IN ('MOOV', 'MIXX', 'CORIS', 'VISA'));
