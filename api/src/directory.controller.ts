import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { parseDirectory, parseId } from './directory.schema';
import { DirectoryService } from './directory.service';

@Controller(':directory')
export class DirectoryController {
  constructor(private readonly service: DirectoryService) {}

  @Get()
  list(@Param('directory') directory: string) {
    return this.service.list(parseDirectory(directory));
  }

  @Get(':id')
  find(@Param('directory') directory: string, @Param('id') id: string) {
    return this.service.find(parseDirectory(directory), parseId(id));
  }

  @Post()
  create(@Param('directory') directory: string, @Body() body: unknown) {
    return this.service.save(parseDirectory(directory), body);
  }

  @Put(':id')
  update(@Param('directory') directory: string, @Param('id') id: string, @Body() body: unknown) {
    return this.service.save(parseDirectory(directory), body, parseId(id));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('directory') directory: string, @Param('id') id: string) {
    await this.service.remove(parseDirectory(directory), parseId(id));
  }
}
