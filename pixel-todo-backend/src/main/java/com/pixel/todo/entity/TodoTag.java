package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@TableName("PIXEL_TODO_TAG")
@Schema(description = "待办事项-标签关联表")
public class TodoTag {

    @Schema(description = "待办事项ID")
    private String todoId;

    @Schema(description = "标签ID")
    private String tagId;
}
