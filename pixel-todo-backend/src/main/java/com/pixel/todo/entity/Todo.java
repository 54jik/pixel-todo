package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@TableName("PIXEL_TODO")
@Schema(description = "待办事项表")
public class Todo {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "待办事项ID")
    private String id;

    @Schema(description = "用户ID")
    private String userId;

    @Schema(description = "待办事项标题")
    private String title;

    @Schema(description = "待办事项描述")
    private String description;

    @Schema(description = "是否完成（0-未完成，1-已完成）")
    private Integer isCompleted;

    @Schema(description = "优先级（1-低，2-中，3-高）")
    private Integer priority;

    @Schema(description = "截止日期")
    private LocalDateTime dueDate;

    @Schema(description = "分类ID")
    private String categoryId;

    @TableField(fill = FieldFill.INSERT)
    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    @Schema(description = "更新时间")
    private LocalDateTime updateTime;

    @JsonIgnore
    @Schema(description = "是否删除（0-未删除，1-已删除）")
    private Integer isDeleted;

    @TableField(exist = false)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "关联标签列表（非持久化字段）")
    private List<Tag> tags;

    @TableField(exist = false)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "关联标签ID列表（非持久化字段）")
    private List<String> tagIds;

    @TableField(exist = false)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "关联子任务列表（非持久化字段）")
    private List<Subtask> subtasks;
}
