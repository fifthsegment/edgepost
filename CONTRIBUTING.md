# Contributing to EdgePost

Thank you for your interest in contributing to EdgePost! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for everyone.

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- Git

### Setup

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/edgepost.git
   cd edgepost
   ```
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Create a branch for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Workflow

### Project Structure

```
edgepost/
├── apps/
│   ├── api/              # Cloudflare Workers API
│   └── web/              # React admin dashboard
├── packages/
│   ├── config/           # Config schema and types
│   ├── shared/           # Shared types and utilities
│   └── email-templates/  # React Email templates
└── migrations/           # D1 database migrations
```

### Running Locally

```bash
# Start all dev servers
pnpm dev

# Start only API
pnpm --filter @edgepost/api dev

# Start only web
pnpm --filter @edgepost/web dev
```

### Building

```bash
# Build all packages
pnpm build

# Build specific package
pnpm --filter @edgepost/api build
```

### Testing

```bash
# Run all tests
pnpm test

# Run tests for specific package
pnpm --filter @edgepost/api test
pnpm --filter @edgepost/config test
pnpm --filter @edgepost/shared test

# Run tests in watch mode
pnpm --filter @edgepost/api test -- --watch
```

### Type Checking

```bash
# Type check all packages
pnpm typecheck
```

## Making Changes

### Commit Messages

Use clear, descriptive commit messages:

- `feat: add subscriber import feature`
- `fix: resolve email validation edge case`
- `docs: update API documentation`
- `refactor: simplify campaign service`
- `test: add subscriber route tests`

### Code Style

- Use TypeScript for all new code
- Follow existing code patterns in the codebase
- Ensure type safety - avoid `any` types
- Write self-documenting code with clear variable/function names

### Testing Requirements

- Add tests for new features
- Ensure existing tests pass
- Aim for meaningful test coverage, not just high numbers

## Pull Request Process

1. **Before submitting:**
   - Run `pnpm build` to ensure all packages build
   - Run `pnpm test` to ensure all tests pass
   - Run `pnpm typecheck` to ensure no type errors

2. **PR Description:**
   - Clearly describe what changes you made
   - Reference any related issues
   - Include screenshots for UI changes

3. **Review Process:**
   - PRs require at least one approval
   - Address review feedback promptly
   - Keep PRs focused - one feature/fix per PR

## Reporting Issues

### Bug Reports

Include:
- Clear description of the bug
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment details (Node version, OS, etc.)

### Feature Requests

Include:
- Clear description of the feature
- Use case / motivation
- Proposed implementation (optional)

## Package-Specific Guidelines

### API (`apps/api`)

- Use Hono's OpenAPI integration for route definitions
- Add Zod schemas for request/response validation
- Handle errors consistently using the error handler middleware

### Web (`apps/web`)

- Use shadcn/ui components where possible
- Follow React Query patterns for data fetching
- Keep components focused and composable

### Shared (`packages/shared`)

- Only add truly shared code here
- Ensure changes don't break dependent packages
- Add tests for new utilities

### Config (`packages/config`)

- Update Zod schema when adding new config options
- Provide sensible defaults
- Add tests for validation logic

## Questions?

Open an issue with the "question" label or start a discussion.

Thank you for contributing!
