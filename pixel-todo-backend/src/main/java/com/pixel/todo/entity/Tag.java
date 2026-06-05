package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("PIXEL_TAG")
@Schema(description = "标签表")
public class Tag {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "标签ID")
    private String id;

    @Schema(description = "用户ID")
    private String userId;

    @Schema(description = "标签名称")
    private String name;

    @Schema(description = "标签颜色")
    private String color;

    @TableField(fill = FieldFill.INSERT)
    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @JsonIgnore
    @Schema(description = "是否删除（0-未删除，1-已删除）")
    private Integer isDeleted;
}
