package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("PIXEL_CATEGORY")
@Schema(description = "待办分类表")
public class Category {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "分类ID")
    private String id;

    @Schema(description = "用户ID")
    private String userId;

    @Schema(description = "分类名称")
    private String name;

    @Schema(description = "分类颜色")
    private String color;

    @Schema(description = "排序序号")
    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    @Schema(description = "更新时间")
    private LocalDateTime updateTime;

    @JsonIgnore
    @Schema(description = "是否删除（0-未删除，1-已删除）")
    private Integer isDeleted;
}
