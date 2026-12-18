# Agent Instructions - Progress Records

## Purpose
This folder (`docs-for-ai/progress-records`) contains development progress logs and design documentation.

## Rules for AI Agents

1. **Keep Implementation Logs Here**
   - When implementing features, create dated log files
   - Format: `YYYY-MM-DD-feature-name.md`
   - Example: `2026-12-18-uc01-task-scheduling.md`

2. **Log Content Should Include**
   - What was implemented
   - Design decisions made
   - Problems encountered and solutions
   - Testing results
   - Next steps

3. **Archive Design Documents**
   - Move design documents here after implementation
   - Keep original filename with timestamp prefix if needed
   - Preserve for future reference and rollback if needed

4. **Never Delete**
   - These logs are historical records
   - They help track project evolution
   - Useful for debugging and understanding past decisions

## Current Progress Records

### Design & Planning
- `PersonalHQ-UC-01-NextJS-Classes.md` - Original class-based design (archived)

### Implementation Logs
- `2026-12-18-uc01-implementation.md` - Initial class-based implementation
- `2026-12-18-refactor-to-functions.md` - Refactoring process log
- `IMPLEMENTATION-SUMMARY.md` - Summary of class-based implementation
- `REFACTORING-COMPLETE.md` - Complete refactoring summary
- `MIGRATION-GUIDE.md` - Detailed migration guide (classes → functions)

### Current Status
✅ **UC-01 Implementation: COMPLETE** (Functional Architecture)
- Architecture: Functions + Types (Next.js idiomatic)
- Validation: Zod schemas
- Database: Prisma with query functions
- Status: Production-ready

## Architecture Evolution

### Version 1.0 (Class-Based) ❌
- Object-oriented design with entities and value objects
- ~1,760 lines of code
- **Issues**: Serialization problems, over-engineering

### Version 2.0 (Functional) ✅ **CURRENT**
- Functional programming with types
- ~1,200 lines of code (32% reduction)
- **Benefits**: Serializable, Next.js idiomatic, simpler

## Key Learnings

1. **Follow framework conventions** - Next.js works best with functions + types
2. **Serialization matters** - Plain objects cross boundaries safely
3. **Less is more** - Simpler code is more maintainable
4. **Zod for validation** - Declarative, type-safe validation
5. **server-only protection** - Critical for security

## Next Implementation Guidelines

When implementing new features:

1. **Start with types** - Define plain types in `types/`
2. **Zod for validation** - Create schemas in `lib/validators/`
3. **Database queries** - One function per operation in `lib/db/`
4. **Business logic** - Pure functions in `lib/services/`
5. **API handlers** - Thin, delegating to service functions
6. **Mark server code** - Add `import 'server-only'` where needed

## Documentation Standards

Each implementation should have:
- [ ] Progress log with date
- [ ] Design decisions documented
- [ ] Code examples
- [ ] Testing approach
- [ ] Known issues/limitations
- [ ] Next steps

---

**Remember**: These logs are your breadcrumbs. They help future you (and other developers) understand *why* decisions were made, not just *what* was implemented.
