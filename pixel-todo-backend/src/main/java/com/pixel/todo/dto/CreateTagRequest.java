package com.pixel.todo.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

public class CreateTagRequest {

    @NotBlank
    @Size(max = 50)
    private String name;

    private String color;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
}
