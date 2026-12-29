# PAYG Health Insurance Launch Readiness

This is the working checklist for moving the Health Insurance app to a usable, operational service. Update the status as each item is confirmed.

## Product and insurer

- [ ] Confirm the underwriting insurer and execute the required commercial agreement.
- [ ] Approve plan pricing, benefits, limits, exclusions, waiting periods, provider network, eligibility, and renewal rules.
- [ ] Define what activates real coverage, policy issuance, cancellation, lapse, refund, and reinstatement.
- [ ] Agree the insurer's claims submission, evidence, adjudication, appeal, and payout process.

## Payments

- [x] Paystack integration is being exercised with demo/test API keys.
- [ ] Keep test keys for staging and confirm successful, failed, duplicate, delayed, and mismatched payment cases.
- [ ] Confirm settlement accounts, fees, and allocation with the insurer and PAYG finance team.
- [ ] Switch to live keys only after insurer/product approval and payment reconciliation sign-off.
- [ ] Connect successful payment to the approved enrollment and policy issuance flow. Wallet funding alone must not be shown as proof of coverage.

## Claims

- [x] Production API claim intake is enabled for eligible active app subscriptions.
- [x] Customer form sends claim type, description, provider, treatment date, and amount to Supabase.
- [x] PAYG admin review supports submitted, under review, approved, rejected, and paid states with transition checks.
- [x] In-app and email updates are sent on claim submission and review changes.
- [ ] Implement secure receipt/document upload and make evidence available to authorized reviewers.
- [ ] Align the current 90-day intake window and eligibility checks with the insurer's approved rules.
- [ ] Connect admin adjudication and payouts to the agreed insurer process; current admin review is a PAYG workflow and does not itself establish insurer approval or payment entitlement.

## Customer verification and contact data

- [x] Email is the only OTP sign-in and verification channel.
- [x] Phone OTP has been removed from backend authentication.
- [x] Customer phone number remains required during onboarding for policy/contact records.
- [ ] Configure and verify Resend API credentials and the approved sender domain for staging and production.
- [ ] Confirm phone number normalization, duplicate handling, consent, and permitted operational messaging.

## Platform and operations

- [x] Deployment setup and environment configuration are considered complete by the project team.
- [ ] Confirm database schema and migrations are applied to the intended staging and production Supabase projects.
- [ ] Confirm backups, access controls, and incident ownership for Supabase and Vercel.
- [ ] Keep USSD/airtime deductions disabled until carrier billing can verify an actual customer charge.

## Staging acceptance pass (last)

Run this only after the product/insurer decisions and implementation work above are ready for review:

- [ ] Register with email OTP, finish onboarding with phone number, sign out, and restore the session.
- [ ] Exercise Paystack demo payments, webhook retries, payment history, and error cases using staging data.
- [ ] Submit a claim with valid and invalid fields; verify the customer sees its reference and status.
- [ ] Review claims as admin through each allowed status transition and confirm email/in-app updates.
- [ ] Verify account ownership and admin access boundaries, mobile layouts, and production-like failure handling.
- [ ] Confirm all coverage and claims wording matches the insurer-approved product terms.

## Launch gate

Do not enable live insurance sales or represent a customer as insured until insurer terms, policy issuance, and claims handling are agreed and implemented. Test-mode Paystack and PAYG claim intake are useful for staging but do not establish insurance coverage.
