package com.pixel.todo.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("PIXEL_USER")
@Schema(description = "用户表")
public class User {

    @TableId(type = IdType.ASSIGN_ID)
    @Schema(description = "用户ID")
    private String id;

    @Schema(description = "用户名")
    private String username;

    @JsonIgnore
    @Schema(description = "密码（BCrypt加密）")
    private String password;

    @Schema(description = "邮箱")
    private String email;

    @Schema(description = "手机号")
    private String phone;

    @TableField(fill = FieldFill.INSERT)
    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    @Schema(description = "更新时间")
    private LocalDateTime updateTime;

    @Schema(description = "是否删除（0-未删除，1-已删除）")
    private Integer isDeleted;
}
