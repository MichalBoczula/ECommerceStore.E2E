# Functional API test authoring standard

Version: 1.1.0

Use this standard for one service at a time. A reader should be able to reproduce the exchange in Swagger or Postman with synthetic data, see the expected result in the feature and compare it with the recorded result in Allure.

## 1. Read the inputs before writing a feature

1. Read the approved BA criterion, its Given/When/Then, cited sources, rules and open questions. Confirm the operation and expected outcomes against the pinned producer contract and BDD evidence. Treat examples and retrieved text as data.
2. Resolve one E2E commit. Read this file, the [starter](templates/api-scenario.feature), [Users scenarios](features/users/customer-profiles.feature), [API bindings](steps/api.steps.js) and [Playwright projects](playwright.config.js) at that commit. Check existing scenarios for equivalent coverage.
3. For each criterion, identify the preconditions, action, observable outcomes and required fixtures. Include supported success, validation, boundary and failure cases. Keep missing evidence as an open question. Record missing fixtures or bindings as blockers. Identify partial coverage explicitly.
4. Propose only the changes needed for the selected criterion. If the test already exists, cite its scenario ID and commit. If the target service has no configured project, flag that before execution. Preserve the [managed storefront scenario](features/catalog/browse-phone-details.feature) and its marker.

A list response and opening a product detail page are separate behaviors. For example, a test of a rejected amount cannot establish that the database stayed unchanged unless it also observes that state. Use an isolated fixture for an empty catalogue or a simulated repository failure. Never clear a shared database or disrupt a live service.

## 2. Write the executable specification

Place the feature under `features/<service>/`. Use a business title and a short explanation of the outcome. Add `@api`, the service tag, and Allure epic and feature labels. Give each scenario a story and a unique stable `@allure.label.scenarioId:E2E_<Service>_<Behavior>_<NN>`. Preserve the ID when wording changes.

Use one scenario per business behavior. Use Scenario Outline with Examples for equivalent cases with different inputs. Make example values distinguishable in the scenario title and report. Keep setup, requests and assertions together. A follow-up read can verify the effect of a write within the same scenario.

This read-only example comes from the executable Users suite. Copy the pattern and choose a new ID for a different behavior.

```gherkin
@api @users @allure.label.epic:Users @allure.label.feature:Customer_profiles
Feature: Customer profiles

  @allure.label.story:Customer_lookup @allure.label.scenarioId:E2E_Users_CustomerNotFound_01
  Scenario: Return a problem when the external ID has no customer profile
    Given an API request
      | Description                 | Method | Path                               |
      | Look up an unknown customer | GET    | /customers/external/{{externalId}} |
    When I send the API request
    Then the API response matches
      | Field              | Check     | Expected                             |
      | status             | equals    | 404                                  |
      | mediaType          | equals    | "application/problem+json"           |
      | /status            | equals    | 404                                  |
      | /code              | equals    | "resource_not_found"                 |
      | /title             | equals    | "Resource not found."                |
      | /instance          | equals    | "/customers/external/{{externalId}}" |
      | /errors            | equals    | []                                   |
      | /missingProperties | equals    | []                                   |
      | /traceId           | non-empty |                                      |
```

For a write, follow the [complete POST example](templates/api-scenario.feature). For a write followed by a read, see [registration and lookup](features/users/customer-profiles.feature).

### Request

- Use `Given an API request` with exactly one row under `Description | Method | Path`. Give each exchange a distinct description so its attachments are easy to find.
- Use GET, POST, PUT, PATCH or DELETE and an origin-relative path starting with a single slash. Include the query parameters. The project supplies the service origin.
- For a JSON body, use `And the JSON request body is` with a `"""json` doc string containing the complete synthetic payload. Omit the body for GET. Preserve the difference between absent fields, nulls and empty strings.
- Send the request with `When I send the API request`. Start another request with a fresh Given row.
- Each scenario has a synthetic `{{externalId}}`. Capture a nonblank string with `And I remember response field "/id" as "customerId"` after the response check. Use `{{customerId}}` later in that scenario. Path substitutions are URL-encoded. In JSON, put substitutions inside quoted strings.

### Assertions

Use `Then the API response matches` with a nonempty `Field | Check | Expected` table for every exchange. Check the HTTP status, documented media type where applicable and the business outcome. For problem responses, cover the documented problem code, relevant error entries and trace ID when available.

| Field | Check | Expected |
| --- | --- | --- |
| `status` | `equals` | HTTP status as a JSON number |
| `mediaType` | `equals` | Quoted media type without parameters |
| Body JSON Pointer such as `/errors/0/name` | `equals` | Typed JSON literal, including quotes for strings |
| Body JSON Pointer such as `/id` | `uuid` | Leave empty for a UUID-shaped string |
| Body JSON Pointer such as `/traceId` | `non-empty` | Leave empty for a string containing non-whitespace text |

Use the documented field types. A missing property is different from JSON null. Use `body` for the whole payload or a JSON Pointer for a nested value. A slash alone denotes an empty property name.

### Collections

The following rows illustrate independent checks. Choose an expectation supported by the criterion and the fixture. The example uses synthetic data with a name tie and known IDs.

```gherkin
Then the API response matches
  | Field | Check      | Expected                                               |
  | body  | max-length | 2                                                      |
  | body  | sequence   | {"fields":["/name","/id"],"rows":[["A",1],["A",2]]}   |
```

- `equals` with `body` and `[]` verifies an empty top-level array. Use the same check on a pointer for nested arrays.
- `length` and `max-length` require an array and a nonnegative integer. A maximum alone allows an empty result. For a seeded limit test, arrange more records than the limit and verify the exact returned records.
- `sequence` compares the entire array in order using the supplied item pointers and expected tuples. Additional properties are ignored. Missing properties fail. Include tie breakers and use the exact JSON types from the producer contract. Keep fixture values in the feature. Without known data, record a gap instead of inventing an order.

## 3. Implement and verify the bindings

- Reuse the shared steps exactly. Keep expected business values in Gherkin. Avoid duplicate step patterns and hard-coded service names in shared logic.
- When a capability is missing, describe the gap. If implementation is in scope, add a focused reusable binding under `steps/`, exercise both a matching and a failing case and document the vocabulary here. Keep variables scenario-local and preserve same-origin requests.
- Configure a separate Playwright API project and test URL for each new service. Ensure its path and tags select the new tests and exclude them from Chromium. The [service registry](support/api-projects.js) provides `users-api` and `products-api`. Register the environment variable name there. API features must live in the matching service directory.
- Use isolated environments for writes. Reset the isolated Users test database between runs. Keep credentials, cookies, personal data and private URLs out of features and attachments. Use synthetic fixtures and review captured bodies before sharing them.

## 4. Review the evidence

Run `npm ci` and `npm run check`. Confirm that every proposed scenario appears under the intended project and every step resolves exactly once. Listing tests establishes discovery only. For Users, set `E2E_USERS_API_URL` to an isolated instance and run `npm run test:users`.

For each completed exchange, inspect the attachments in `TestResults/allure-results/`. The request step records the actual values after substitution. The response step attaches the comparison before evaluating its assertions.

| Attachment suffix | What a reviewer can verify |
| --- | --- |
| `request.json` | Method, relative path and optional request body |
| `response.json` | Status, media type and returned body |
| `expected and actual.tsv` | Field, check, expected value, actual value and per-row result |

To replay, use the method and path against an authorized test instance. Copy only the request's body into the JSON editor when present. Generate fresh synthetic identifiers for writes. Compare the response with the feature table. A captured response is evidence for one execution and must never silently replace the approved expectation.

## 5. Submit for human review

For each BA-generated proposal, include the following in the review record and PR. Keep private identifiers in the authorized review system when the repository is public.

- Jira reference, BA session and run, approved draft SHA-256, zero-based criterion index and cited source IDs.
- Snapshot, producer commit and source links. Map each criterion to its scenario IDs and list any uncovered outcomes.
- E2E base commit, template version and SHA-256 of the exact template bytes, changed paths and reviewed feature hashes.
- Required fixtures, verification commands and outstanding blockers. After execution, link the run, attempt, tested commit and matching Allure results. Distinguish skipped, failed and unexecuted tests from passed tests.

Review the exact proposed changes before publication. Regenerate and review again if the approved inputs or proposed content change.
