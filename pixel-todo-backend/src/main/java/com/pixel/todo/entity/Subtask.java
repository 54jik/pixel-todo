package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("PIXEL_SUBTASK")
@Schema(description = "子任务表")
public class Subtask {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "子任务ID")
    private String id;

    @Schema(description = "待办事项ID")
    private String todoId;

    @Schema(description = "子任务标题")
    private String title;

    @Schema(description = "是否完成（0-未完成，1-已完成）")
    private Integer isCompleted;

    @Schema(description = "排序序号")
    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @JsonIgnore
    @Schema(description = "是否删除（0-未删除，1-已删除）")
    private Integer isDeleted;
}
