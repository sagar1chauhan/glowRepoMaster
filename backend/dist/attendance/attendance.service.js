"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../database/database.service");
let AttendanceService = class AttendanceService {
    db;
    constructor(db) {
        this.db = db;
    }
    async checkin(context, data) {
        let resolvedMemberId = data.member_id;
        let memberRecord = null;
        const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
        if (!uuidRegex.test(resolvedMemberId)) {
            const memberQuery = `SELECT id, gym_id FROM members WHERE phone = $1 LIMIT 1`;
            const members = await this.db.queryWithContext(memberQuery, [resolvedMemberId], context);
            if (!members || members.length === 0) {
                throw new common_1.NotFoundException('Member not found with this phone number');
            }
            memberRecord = members[0];
            resolvedMemberId = memberRecord.id;
        }
        else {
            const memberQuery = `SELECT id, gym_id FROM members WHERE id = $1 LIMIT 1`;
            const members = await this.db.queryWithContext(memberQuery, [resolvedMemberId], context);
            if (!members || members.length === 0) {
                throw new common_1.NotFoundException('Member not found with this ID');
            }
            memberRecord = members[0];
        }
        let resolvedGymId = data.gym_id;
        if (resolvedGymId && !uuidRegex.test(resolvedGymId)) {
            resolvedGymId = undefined;
        }
        resolvedGymId = resolvedGymId || context.gym_id || memberRecord.gym_id;
        if (!resolvedGymId) {
            throw new Error('Gym ID is missing and could not be resolved');
        }
        const query = `
      INSERT INTO attendance (member_id, gym_id)
      VALUES ($1, $2)
      RETURNING *
    `;
        const params = [
            resolvedMemberId,
            resolvedGymId
        ];
        const result = await this.db.queryWithContext(query, params, context);
        return result[0];
    }
    async getTodayCount(context) {
        const query = `
      SELECT COUNT(*) as count 
      FROM attendance 
      WHERE DATE(check_in_time) = CURRENT_DATE
    `;
        const result = await this.db.queryWithContext(query, [], context);
        return { count: parseInt(result[0].count, 10) };
    }
};
exports.AttendanceService = AttendanceService;
exports.AttendanceService = AttendanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], AttendanceService);
//# sourceMappingURL=attendance.service.js.map