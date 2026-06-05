package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("PIXEL_MENU")
@Schema(description = "系统菜单表")
public class Menu {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "菜单ID")
    private String id;

    @Schema(description = "菜单名称")
    private String name;

    @Schema(description = "路由路径")
    private String path;

    @Schema(description = "组件名称")
    private String component;

    @Schema(description = "图标")
    private String icon;

    @Schema(description = "排序序号")
    private Integer sortOrder;

    @Schema(description = "是否可见（0-隐藏，1-可见）")
    private Integer visible;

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
