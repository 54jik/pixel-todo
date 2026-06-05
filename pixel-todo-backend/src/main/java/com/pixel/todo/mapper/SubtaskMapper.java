package com.pixel.todo.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pixel.todo.entity.Subtask;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SubtaskMapper extends BaseMapper<Subtask> {
}
