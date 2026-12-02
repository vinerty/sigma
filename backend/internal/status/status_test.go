package status

import "testing"

func TestAuthorCannotPublish(t *testing.T) {
	if AuthorMaySet(Draft, Published) {
		t.Fatal("author must not publish")
	}
	if AuthorMaySet(Draft, Approved) {
		t.Fatal("author must not approve")
	}
	if !AuthorMaySet(Draft, Submitted) {
		t.Fatal("author should submit a draft")
	}
	if !AuthorMaySet(Revision, Resubmitted) {
		t.Fatal("author should resubmit after revision")
	}
	if AuthorMaySet(Reviewing, Draft) {
		t.Fatal("author must not pull a manuscript out of review")
	}
}

func TestKnownStatuses(t *testing.T) {
	if !Known(Published) || Known("Опубликовано") {
		t.Fatal("status vocabulary mismatch")
	}
	if !Public(Published) || Public(Draft) {
		t.Fatal("public visibility mismatch")
	}
}
