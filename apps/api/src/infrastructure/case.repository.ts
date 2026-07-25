import { Injectable } from "@nestjs/common";
import type { CaseSummary } from "../domain/case.entity";
@Injectable()
export class CaseRepository {
  async findPublished(): Promise<CaseSummary[]> { return [
    {id:"case001",title:"Tiếng Chuông Lúc 0 Giờ",description:"Một căn phòng khóa kín và mốc thời gian giả.",difficulty:"MEDIUM",estimatedTime:75,tags:["locked-room","timeline"],version:"1.0.0"},
    {id:"case002",title:"Chuyến Tàu Cuối",description:"Một hành khách biến mất giữa hai ga.",difficulty:"MEDIUM",estimatedTime:75,tags:["train","alibi"],version:"1.0.0"},
    {id:"case003",title:"Phòng 404",description:"Cuộc gọi từ căn phòng không tồn tại.",difficulty:"HARD",estimatedTime:90,tags:["technology","architecture"],version:"1.0.0"},
    {id:"case004",title:"Bức Tranh Sau Lớp Kính",description:"Một kiệt tác biến mất trong bốn phút mất điện.",difficulty:"EASY",estimatedTime:45,tags:["museum","art-theft","observation"],version:"1.0.0"},
    {id:"case005",title:"Bản Nhạc Không Người Chơi",description:"Một buổi độc tấu vang lên trong căn phòng không có người chơi.",difficulty:"MEDIUM",estimatedTime:70,tags:["music","mechanism","alibi"],version:"1.0.0"},
    {id:"case006",title:"Hải Đăng Tắt Lúc Bình Minh",description:"Đèn biển tắt giữa bão và một tàu hàng biến mất.",difficulty:"HARD",estimatedTime:100,tags:["maritime","survival","conspiracy"],version:"1.0.0"},
  ]; }
}
