# ECommerceStore.E2E agent instructions

## Authoring a scenario

Read [template.md](template.md) before proposing functional API tests. It defines the Gherkin format, implementation requirements, evidence and review checklist. Read the referenced files from the same commit. If the standard and bindings disagree, report the mismatch before generating tests.

Use the [API starter](templates/api-scenario.feature) for a new scenario. Preserve the wording and managed marker of the QA-owned storefront feature. Keep browser steps under the Chromium project.

## Allure and LiveDocs

Each completed exchange attaches its description, method, path and actual JSON request, followed by the HTTP status, media type and response body. The response step attaches the expected and actual values as a table. Business failures should verify the status, problem code, relevant error entries and `traceId`. Keep the Gherkin, report and request evidence together when handing off a failure.

Run `npm run check` to generate and list the tests. Run `npm run test:users` with `E2E_USERS_API_URL` for a real Users test run. The **Storefront E2E** workflow has a `users-api` choice and an optional `users_api_url` input. Collect `TestResults/allure-results/` from the `users-api-test-results` artifact. Include the actual run and any verification limits in the PR.

A future LiveDocs snapshot can use the committed features and the flat raw Allure results with their attachments, source commit and CI run. The current LiveDocs service bundle also requires OpenAPI, flows and validation exports. Register E2E as a test-report producer when adding its bundle and portal entry. [LiveDocs artifact contract](https://github.com/MichalBoczula/ECommerceStore.LiveDocs/blob/main/docs/artifact-contract.md)

## Complete Users examples

These examples exercise registration and lookup through the public HTTP contract. The validation scenario uses a follow-up GET to check that the rejected profile is absent. Read the complete executable scenarios in [customer-profiles.feature](features/users/customer-profiles.feature).

| E2E scenario | Producer acceptance evidence |
| --- | --- |
| Register and retrieve the profile | [CreateCustomerSuccess](https://github.com/MichalBoczula/ECommerceStoreUsers/blob/a654c3feb41dbb87bf1274743749007761cdf9dc/tests/ECommerceStoreUsers.AcceptanceTests/Features/Customers/CreateCustomerSuccess/CreateCustomerSuccess.feature) · [GetCustomerSuccess](https://github.com/MichalBoczula/ECommerceStoreUsers/blob/a654c3feb41dbb87bf1274743749007761cdf9dc/tests/ECommerceStoreUsers.AcceptanceTests/Features/Customers/GetCustomerSuccess/GetCustomerSuccess.feature) |
| Reject a blank billing city | [CreateCustomerValidationError](https://github.com/MichalBoczula/ECommerceStoreUsers/blob/a654c3feb41dbb87bf1274743749007761cdf9dc/tests/ECommerceStoreUsers.AcceptanceTests/Features/Customers/CreateCustomerValidationError/CreateCustomerValidationError.feature) |
| Look up a missing customer | [GetCustomerNotFound](https://github.com/MichalBoczula/ECommerceStoreUsers/blob/a654c3feb41dbb87bf1274743749007761cdf9dc/tests/ECommerceStoreUsers.AcceptanceTests/Features/Customers/GetCustomerNotFound/GetCustomerNotFound.feature) |
