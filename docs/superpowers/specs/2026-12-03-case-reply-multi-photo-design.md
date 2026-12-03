# Multiple evidence photos on NC / CC case replies

**Intent:** the subcontractor leader can attach 1 to 5 evidence photos (JPG/PNG, 5 MB each) to one reply.

**Approaches:** (1) JSON column `response_photos`, chosen: small and enough for a plain list. (2) Separate photos table: only needed for per-photo captions or uploader. (3) JSON inside the old column: mixes formats.

**Design:**
- Migration adds `response_photos` to `non_conformances` and `client_complaints` and copies existing `response_photo` values into it.
- Reply box: add/remove photos with thumbnails before submitting.
- Case views show a thumbnail grid, each opening in the image viewer.
- Resubmitting after a return replaces the whole set. Deleting an inspection removes every photo.

**Non-goals:** captions, editing a submitted reply.

**Deploy note:** PHP `post_max_size` must allow about 25 MB.
