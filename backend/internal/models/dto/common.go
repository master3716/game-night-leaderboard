package dto

import "github.com/google/uuid"

// IDPath is the {id} path parameter shared by single-resource routes.
type IDPath struct {
	ID uuid.UUID `path:"id" format:"uuid" doc:"Resource ID"`
}

// Pagination holds the query parameters shared by list routes.
type Pagination struct {
	Page     int `query:"page" minimum:"1" default:"1" doc:"Page number, starting at 1"`
	PageSize int `query:"page_size" minimum:"1" maximum:"100" default:"20" doc:"Items per page"`
}

// ListMeta describes the page returned by a list route.
type ListMeta struct {
	Page     int   `json:"page"`
	PageSize int   `json:"page_size"`
	Total    int64 `json:"total" doc:"Total number of items across all pages"`
}
