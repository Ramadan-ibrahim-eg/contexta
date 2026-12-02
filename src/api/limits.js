// All limits in one place. Sizes are UTF-8 bytes.
export const LIMITS = {
  QUOTA_BYTES: 500 * 1024,        // per member, shared by all of the member's contexts
  VALUE_MAX_BYTES: 100 * 1024,    // one value
  NAME_MAX_BYTES: 128,            // one entry name
  CONTEXT_NAME_MAX_CHARS: 100,
  CONTEXTS_PER_MEMBER: 10,
  PIN_FAILS_PER_HOUR: 10,         // per context
  RETENTION_DAYS: 30,             // after the member's last login
  IMPORT_MAX_BYTES: 100 * 1024,   // one uploaded file (counts toward the member's quota)
  IMPORT_B64_MAX: 140 * 1024,     // the file as base64 in a context.import request
  IMPORT_MAX_ENTRIES: 200,        // notes from one file
  BODY_MAX_BYTES: 150 * 1024,     // one POST body (an import is base64: 4/3 the file plus the wrapper)
};
