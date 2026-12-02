package status

const (
	Draft        = "Черновик"
	Submitted    = "Отправлена"
	InQueue      = "На рассмотрении"
	Reviewing    = "На рецензировании"
	Revision     = "Требуются исправления"
	Resubmitted  = "Повторно отправлена"
	Approved     = "Одобрена"
	Rejected     = "Отклонена"
	Published    = "Опубликована"
)

var All = []string{Draft, Submitted, InQueue, Reviewing, Revision, Resubmitted, Approved, Rejected, Published}

func Known(value string) bool {
	for _, item := range All {
		if item == value {
			return true
		}
	}
	return false
}

func AuthorMaySet(from, to string) bool {
	if to == Approved || to == Published || to == Rejected || to == Reviewing || to == InQueue {
		return false
	}
	switch from {
	case Draft:
		return to == Draft || to == Submitted
	case Revision:
		return to == Revision || to == Resubmitted
	default:
		return false
	}
}

func Public(value string) bool {
	return value == Published
}
