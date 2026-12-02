package metrics

import "sort"

// HIndex is the largest h such that the author has h papers with at least h citations each.
func HIndex(counts []int) int {
	sorted := append([]int(nil), counts...)
	sort.Slice(sorted, func(i, j int) bool { return sorted[i] > sorted[j] })
	h := 0
	for i, count := range sorted {
		if count >= i+1 {
			h = i + 1
			continue
		}
		break
	}
	return h
}

func Sum(counts []int) int {
	total := 0
	for _, count := range counts {
		total += count
	}
	return total
}
