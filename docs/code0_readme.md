## Development with Code0 (CodeZero)

I used Code0, Frigga Cloud's AI extension for VS Code, during the final development and review phase of this project. Below are five specific ways it helped, what I independently verified, and the outcome of each.

### 1. Understanding the codebase architecture
- **What I asked:** Explain how the frontend, backend and database connect, and where authentication is handled.
- **What Code0 suggested:** It mapped the React frontend (`frontend/src/features`) to the Express API (`backend/src/routes`, `services`, `models`) and pointed to JWT-based authentication in the auth middleware and `AuthContext` on the frontend.
- **What I verified:** I opened the named files myself and traced a login request from the React login page through the API route to the auth service and user model.
- **Outcome:** I could explain the full request flow confidently and confirmed the layered structure (routes → services → models) is consistent across modules.

### 2. Reviewing the appointment booking flow
- **What I asked:** Review the appointment booking flow for correct validation and error handling, and flag any bugs.
- **What Code0 suggested:** It highlighted the validator middleware and service-layer checks, and suggested verifying edge cases such as booking an already-taken slot and invalid date inputs.
- **What I verified:** I read the appointment service and validators myself and tested booking flows manually, including invalid inputs, to confirm errors are returned with proper status codes instead of crashing.
- **Outcome:** Validation and error handling behaved as expected; I documented the tested edge cases in my own notes for the review discussion.

### 3. Making a small improvement safely
- **What I asked:** Suggest one small, safe improvement I could apply and verify quickly.
- **What Code0 suggested:** A focused improvement in validation/error messaging rather than a large refactor, so the change stayed reviewable.
- **What I verified:** I applied the change myself, re-ran the backend tests and the affected user flow in the browser, and confirmed nothing else broke.
- **Outcome:** The improvement was committed only after tests and manual checks passed.

### 4. Checking test coverage
- **What I asked:** Look at `backend/tests/api.test.js`, identify an important endpoint that is not tested, and suggest one test case.
- **What Code0 suggested:** It compared the existing tests against the route list and proposed an additional API test for an uncovered flow.
- **What I verified:** I ran `npm test` in the backend myself and reviewed the test output rather than trusting the summary.
- **Outcome:** I confirmed the existing test suite passes and understood which flows are covered and which are not.

### 5. Reviewing the README against the requirements
- **What I asked:** Review this README against the assessment requirements — features, tech stack, architecture, setup, API table, screenshots and limitations — and flag what is missing or unclear.
- **What Code0 suggested:** It confirmed most sections were present and flagged screenshots/demo material as the main gap.
- **What I verified:** I checked the README section by section myself and added the missing material.
- **Outcome:** The README now covers the required sections, including this Code0 experience log.

### Overall reflection
Code0 was most useful for codebase understanding and targeted review — tracing flows across frontend and backend and suggesting focused checks. I treated every suggestion as a hypothesis: I read the code myself, ran the tests, and tested flows manually before accepting any change. That verification step is what made the tool valuable rather than a shortcut.