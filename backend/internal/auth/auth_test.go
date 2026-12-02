package auth

import "testing"

func TestPasswordRoundTrip(t *testing.T) {
	hash, err := HashPassword("sigma-dev-only")
	if err != nil {
		t.Fatal(err)
	}
	if !CheckPassword(hash, "sigma-dev-only") {
		t.Fatal("expected password to match")
	}
	if CheckPassword(hash, "other-password") {
		t.Fatal("expected password to be rejected")
	}
}

func TestRefreshIsHashed(t *testing.T) {
	plain, hash, err := NewRefresh()
	if err != nil {
		t.Fatal(err)
	}
	if plain == hash {
		t.Fatal("refresh token must not be stored as the raw value")
	}
	if HashToken(plain) != hash {
		t.Fatal("hash mismatch")
	}
}
