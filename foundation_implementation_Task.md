Life OS — Foundation Implementation
Read AGENTS.md and the repository inspection report.
Implement the approved project foundation using the existing Expo application. Do not recreate the Expo project.
Decisions
Relocate app/mobile to apps/mobile, preserving all existing Expo functionality.
Use npm workspaces.
Retain the existing Expo SDK 58 and compatible dependency versions.
Use Node.js 22.13+.
Create the Next.js website inside apps/website.
Create minimal shared TypeScript packages.
Establish the Supabase project structure without implementing product database features yet.
Apply the Life OS dark-purple design foundation to the mobile and website shells.
Preserve the existing Git repository. Never initialise nested repositories.
Implementation tasks
A. Monorepo
Create the root package.json.
Configure npm workspaces for apps/* and packages/*.
Relocate the Expo application.
Consolidate dependency installation at the root.
Ensure one root package-lock.json.
Configure appropriate root scripts.
B. Shared packages
Create:
@lifeos/shared-types
@lifeos/shared-utils
@lifeos/shared-validation
Give each package its own package.json, TypeScript configuration and public exports.
C. Website
Scaffold Next.js with TypeScript in apps/website.
Create placeholder routes for Home, My Journey and Monthly Reports.
Apply the shared Life OS visual foundation.
Ensure the website runs independently.
D. Supabase
Add Supabase CLI configuration structure.
Prepare migrations and Edge Function directories.
Add appropriate environment variable examples.
Do not implement database schema or authentication yet.
E. Mobile
Preserve the existing Expo Router structure.
Update app name and configuration to Life OS.
Configure the dark-purple design foundation.
Configure ESLint.
Resolve the existing TypeScript errors.
F. Documentation
Update README.md and DEVELOPMENT_LOG.md to reflect the actual implementation.
Do not invent or replace the existing PRD or technical specification. Preserve their existing requirements.
Verification
Run and report:
Root dependency installation.
Mobile TypeScript check.
Website TypeScript check.
Shared package TypeScript checks.
Mobile lint.
Expo Doctor.
Website production build.
Resolve errors before declaring completion.
Do not commit or push changes.
At the end, provide:
Files created, moved and modified.
Commands executed.
Verification results.
Remaining issues.
Do not silently skip failed checks.