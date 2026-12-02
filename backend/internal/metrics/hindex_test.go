package metrics

import "testing"

func TestHIndex(t *testing.T) {
	if HIndex(nil) != 0 {
		t.Fatal("empty list")
	}
	if HIndex([]int{3}) != 1 {
		t.Fatal("one cited paper has h = 1")
	}
	if HIndex([]int{0}) != 0 {
		t.Fatal("uncited paper has h = 0")
	}
	if HIndex([]int{1, 4, 2, 0}) != 2 {
		t.Fatal("expected h = 2")
	}
	if Sum([]int{3, 2}) != 5 {
		t.Fatal("sum")
	}
}
