/**
 * Phase 0 Security Test Specification for Firestore Rules
 * Verifies the "Dirty Dozen" payloads against the Eight Pillars.
 * Note: Intended to run against @firebase/rules-unit-testing with local Firestore emulator.
 */
export const DIRTY_DOZEN_ASSERTIONS = [
  { id: 1, name: 'Unauthenticated read on draft memory', collection: 'memories', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unfiltered list query exposing drafts', collection: 'memories', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Non-owner create on memories', collection: 'memories', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Public user self-registration in admins', collection: 'admins', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified email spoofing owner email', collection: 'memories', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow update injecting unknown field', collection: 'memories', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Document ID poisoning (>128 chars)', collection: 'memories', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Mutation of immutable ownerId/createdAt', collection: 'memories', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Forged client-side createdAt timestamp', collection: 'memories', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized title or unbounded array write', collection: 'memories', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unauthenticated read of admin PII document', collection: 'admins', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Visitor update or delete on hopes note', collection: 'hopes', operation: 'delete', expected: 'PERMISSION_DENIED' },
] as const;
