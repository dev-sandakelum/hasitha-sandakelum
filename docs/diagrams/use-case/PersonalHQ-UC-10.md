# UC-10 Connect a REST API

**PersonalHQ — Next.js personal website / Fully dressed use case**

Connect a REST API in Settings so its returned information can appear on the personal dashboard. TECMIS is preconfigured. Other APIs, including a custom LMS, can be added manually.

## Scope and actors

- **Scope and level** — PersonalHQ Settings, navigation and API source pages. User goal.
- **Primary actor** — The authenticated website owner.
- **Supporting actor** — The REST API service.
- **Owner’s interests** — Add a source, verify its response and control whether its data appears.
- **Trigger** — The owner selects **Enable** for TECMIS or **Add REST API** for another service in Settings.

## Preconditions

1. The owner is signed in.
2. The Next.js server has successfully connected to the database and can save source configuration.
3. For custom sources, the owner has the endpoint and any required credentials.

## Preconfigured TECMIS source

1. On first authenticated access, Settings lists **TECMIS** automatically. No endpoint, credentials, mapping form or manual save is required. New installations start with it disabled.
2. The server reads `TECMIS_ACCESS_LINK` and `TECMIS_API_KEY` from the server environment. It sets the URL query parameter `key` once, replacing any existing value. Keep both values out of browser responses, logs and the preset record.
3. **Enable** tests the GET response against the supplied root-array mapping. Only a successful fetch and confirmed write enable the source. On failure, keep it disabled and allow another attempt.
4. Continue at step 7 below. Refresh uses the current server configuration. Disabling, renaming or restarting must not recreate the preset or reset its state. Reuse a matching existing TECMIS entry and preserve its ID and cached data.

## Main success scenario for manually added APIs

1. The owner opens Settings and selects **Add REST API**.
2. The owner enters a source name and HTTPS endpoint, selects GET and supplies any required query parameter or authentication value.
3. The owner selects **Test connection**. The Next.js server sends the request and reports the result.
4. PersonalHQ shows a limited preview of the response. PersonalHQ recognizes the root array and previews each item using its title, body, type and createdAt fields. The owner confirms the mapping.
5. The owner saves the source. The server stores its configuration and confirms the database write.
6. In Settings, the owner turns on the enable button for the source. The server confirms the enabled state.
7. PersonalHQ adds a navigation tab named after the source. The owner opens it to view that API’s complete list of available items and their details.
8. PersonalHQ retrieves data for the enabled source and displays its mapped items on its page and summary information on the dashboard, with its last successful update time.

## Extensions and exceptions

- **2a. Missing or invalid configuration** — Explain the affected field and keep the form open.
- **3a. Timeout or failed response** — Show a useful error and allow a retry. Do not enable the source.
- **3b. Authentication fails** — Request corrected credentials. Do not reveal secrets in errors.
- **4a. Unsupported or unexpected response** — Show the problem and allow the owner to adjust the mapping. A successful HTTP response alone does not guarantee usable data.
- **5a. Save fails** — Keep the draft and offer Retry. Do not claim the source is connected until the database confirms the save.
- **8a. Refresh fails** — Show the last successful update as stale and allow retry. Other sources and tasks remain available.
- **6a. Owner disables the source** — Save the disabled state, remove its navigation tab and hide its dashboard data. Stop refreshes and discard any response that arrives after disabling. Keep the configuration so it can be enabled again.
- **7a. Direct access to disabled source** — Block the source page and show a disabled message with a link to Settings.
- **7b. No items or unavailable data** — Show an empty state for a successful empty response. On failure, show an error or stale state and allow Retry.
- **6b. Enable-state save fails** — Keep the previously confirmed state, inform the owner and allow Retry.

## Guarantees

- **Success** — The saved enabled source has a navigation tab bearing its configured name. Its page displays available mapped data and its summary appears on the dashboard.
- **Minimum** — A failed test, cancelled setup or failed save does not change existing sources or their data.

## Requirements and acceptance checks

- The endpoint is configured per source. A URL like `https://db-monitor-api.vercel.app/api/items?key=<API_KEY>` is an example, not a verified response schema.
- Requests and credentials are handled on the Next.js server. Store credentials securely, mask them in Settings and exclude them from browser responses and logs. Support query parameters when the API requires them.
- Apply outbound URL validation to prevent requests to loopback, private and metadata addresses, including redirects and DNS changes. Set timeouts and response-size limits.
- The owner can configure multiple sources independently. Only enabled sources provide dashboard data.
- Each saved API has its own enable/disable control in Settings. The source name is the navigation label. Use a stable source ID for its page so similar or renamed labels do not collide. Persist the enabled state across reloads.
- An enabled source keeps its page if a later refresh fails. Clearly mark stale content or show an error with Retry. A disabled source is not accessible by direct URL and does not display data.
- The source page provides a full list of available items, item details, last successful update and manual refresh. Support a readable empty state and handle longer lists. An API can be enabled only after its configuration and response mapping have been successfully tested.
- Initial scope is read-only GET requests. Refresh frequency and exact field mappings depend on the API.

- [ ] Verify TECMIS appears once without configuration, enables in one step, and stays disabled after a restart when switched off.
- [ ] Add an endpoint, test it, map its response and confirm its data appears after enabling.
- [ ] Return an error or an unexpected response and verify that the source is not falsely marked as working.
- [ ] Disable one source while a request is running. Verify that its data stays hidden and the other sources remain available.
- [ ] Restart the website and verify that the saved configuration persists without exposing the credential.
- [ ] Enable API A and API B. Verify each gets its own named tab and page showing only its own items. Rename API A and confirm its tab label updates without affecting API B.
- [ ] Disable API A, reload and try its direct page URL. Verify its tab and data are hidden and API B remains available. Re-enable API A and verify its tab and page return.
- [ ] Attempt a local or private-network URL and verify that the server rejects it.

## Supplied response mapping

The supplied sample is a JSON array. Each of its 76 objects contains the fields below. Treat this as the observed sample, not a guarantee that all future responses have the same shape.

| API field | Proposed use |
| --- | --- |
| `id` | Item identity, scoped to its connected source for deduplication. |
| `title` | Notice title. |
| `body` | Notice content in Markdown, including links and possible HTML. |
| `type` | API category label. The sample contains `info` and `tecmis`. |
| `createdAt` | Item timestamp, distinct from dates mentioned in the notice body. |
| `updatedAt` | Source update timestamp used to identify changes when reliable. |
| `seen` | Source-provided read indicator. |
| `done` | Source-provided completion indicator, distinct from a calendar task. |
| `source`, `state` | Source metadata. Preserve values without assuming undocumented semantics. |

Timestamps in the sample have no timezone offset. Confirm the API's timezone before converting them. Display Markdown safely, sanitize any HTML and validate links. Treat notice text and embedded links as untrusted data. Preserve source status values and avoid writing them back without an explicitly supported API operation. Do not turn dates in notice text into calendar tasks automatically.

- [ ] Parse the root array, display each title and its safely rendered body, and retain its source-scoped ID.
- [ ] Refresh a changed item without creating a duplicate, and handle an empty array as a successful response.
- [ ] Handle missing or invalid fields safely. Confirm the intended timezone and how `seen` and `done` should behave before enabling write-back.

