# TokenMeter — Project Retrospective

## 1. What was the hardest bug, and how did you debug it?

One of the hardest problems I faced was implementing the report-saving functionality with Supabase. The calculator was working, but the application was unable to save the generated report in the database.

The report API initially returned an error related to a missing RPC function. During debugging, I also found that the application generated a text-based report ID while the database expected a UUID. This helped me understand that fixing the first visible error does not necessarily solve the complete problem.

The implementation was updated to generate UUIDs using crypto.randomUUID(). The database function was also updated to accept the correct parameter type. After applying the required database migration, I tested the report-saving process again and verified that the lead and its corresponding report were stored correctly.

This problem helped me understand the importance of checking both application logic and the actual database schema. It also showed me why local tests alone are not enough when an application depends on external services.

In my next project, I would verify database schemas, API contracts and required migrations before connecting the frontend to the backend. This would make integration easier and reduce debugging time.

---

## 2. Describe an engineering decision you changed during development.

At the beginning of the project, I tried to implement too many features together. The application started becoming complicated, and it was difficult to understand how the different parts were connected.

I decided to change my approach and focus on completing the basic calculator first. Once the user inputs and cost calculations were working, I gradually introduced multiple workloads, AI extraction, optimization strategies and backend integration.

Another important technical change was replacing local file-based security guards with database-backed guards. Local files were convenient during development, but they were not suitable for coordinating request limits and duplicate protection across multiple serverless instances.

The production implementation was moved to Supabase RPC functions so that different application instances could use shared security state. This introduced an additional database dependency, but it was a more appropriate approach for a deployed application.

These changes taught me that a solution which works locally may not always be suitable for production. I also learned that completing a smaller working feature before adding complexity makes development, debugging and testing easier.

For future projects, I would continue with an incremental approach and consider deployment requirements earlier in the development process.

---

## 3. How did your AI extraction prompt evolve?

The purpose of using Gemini in TokenMeter was to make workload configuration easier for users. Instead of requiring users to fill every input manually, the application allows them to describe their AI usage in plain English.

An important challenge was converting an unstructured description into reliable calculator inputs. A general instruction to extract workload information was not sufficient because users may provide incomplete information or mention models that are not available in the pricing catalog.

The final prompt provides supported model information, task types, quality requirements and structured output rules. Missing critical values must remain unknown rather than being invented.

For example, if a user describes 100,000 monthly requests but does not provide average input and output tokens, the application should leave those values for the user to complete. Similarly, an unavailable model should not be silently replaced with another model.

I added schema validation, editable extracted fields and labels for inferred values. The manual calculator remains available if extraction fails.

This work helped me understand that AI-generated data needs validation before it is used by an application. I also learned why AI should be used for interpreting natural language, while cost calculations and recommendations should remain controlled by deterministic code.

---

## 4. How did you use AI tools, and what mistakes did you identify?

I used Antigravity and Codex to assist with implementation, debugging, code improvements and testing. I also used ChatGPT for planning, understanding project concepts and troubleshooting guidance.

My role involved understanding the requirements, reviewing generated solutions, testing application behavior and identifying areas that needed improvement.

One problem was an incorrect report ID type during Supabase integration. Another issue involved TypeScript compatibility in the chart components. A more important security concern was an actual API key being placed in an example environment file, which was subsequently replaced with a placeholder.

I also encountered situations where provider pricing information needed to be checked against official documentation instead of accepting generated information directly.

During performance testing, I initially received a Lighthouse score of 75 on localhost. After understanding the difference between development and production mode, I created a production build and tested again. The homepage performance score improved to 99.

These experiences showed me that AI assistance can speed up development, but its suggestions should not be accepted without verification.

I used automated tests, browser testing, production builds, official documentation and GitHub Actions to review the results. In future projects, I would perform security and integration checks earlier instead of leaving them until the final stages.

---

## 5. How would you assess your own performance?

I am satisfied with the progress I made while developing TokenMeter. I started by understanding the basic concepts of LLM pricing and gradually built a working application with AI extraction, cost optimization, backend integration and public report sharing.

| Area | Self-rating |
|------|-------------|
| Development discipline | 9/10 |
| Code quality | 8/10 |
| UI and design | 9/10 |
| Problem-solving | 9/10 |
| Product thinking | 8/10 |
| Overall | 43/50 |

I consider consistency and problem-solving to be my main strengths. I divided the project into manageable daily tasks, maintained Git commits and tested the application throughout development.

I focused on keeping the interface professional, responsive and easy to use. Achieving a local production homepage Lighthouse performance score of 99, along with 100 in accessibility, best practices and SEO, was an important outcome for me.

One area where I could improve is identifying production integration requirements earlier. Database configuration, email restrictions and performance testing required additional effort during development.

I also recognize that product development is not limited to writing code. Customer feedback, accurate pricing information and real-world workload evaluation are equally important.

In my next project, I would focus more on early customer validation, integration testing and production planning.

Overall, TokenMeter helped me improve my technical skills, decision-making and understanding of how to develop an application around a real business problem.
