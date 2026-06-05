package com.pixel.todo.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

public class CreateCategoryRequest {

    @NotBlank
    @Size(max = 100)
    private String name;

    private String color;

    private Integer sortOrder;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
}
