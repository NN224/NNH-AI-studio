# `.ai-docs/` is not a source of requirements

Date: 2026-10-19. Decided by: the owner.

## Decision
The owner did not write `.ai-docs/` and does not know its content. Earlier agents produced it while the project was neglected, and parts are wrong. Treat it as hints about past intent only.

## Why
Features were being kept or built because a doc said so, not because they work or help a venue owner.

## How to apply
Judge every feature by verified behaviour and value to the user. If code or a doc is wrong, say so to the owner. Current truth lives in `docs/`.
