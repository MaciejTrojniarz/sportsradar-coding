export interface Match {
    id: string;
    home: {
        name: string;
        score: number;
    };
    away: {
        name: string;
        score: number;
    };
}