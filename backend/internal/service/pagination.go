package service

import "gamenight/internal/models/dto"

const (
	defaultPageSize = 20
	maxPageSize     = 100
)

// pageBounds returns the offset and limit for p and the normalised
// pagination, falling back to sane values if p is out of range.
func pageBounds(p dto.Pagination) (offset, limit int, normalised dto.Pagination) {
	if p.Page < 1 {
		p.Page = 1
	}
	if p.PageSize < 1 {
		p.PageSize = defaultPageSize
	}
	if p.PageSize > maxPageSize {
		p.PageSize = maxPageSize
	}
	return (p.Page - 1) * p.PageSize, p.PageSize, p
}

func listMeta(p dto.Pagination, total int64) dto.ListMeta {
	return dto.ListMeta{Page: p.Page, PageSize: p.PageSize, Total: total}
}
