import type {BaseQueryFn,FetchArgs,FetchBaseQueryMeta} from '@reduxjs/toolkit/query/react';
import type {BatchIssue} from '@/components/editorial/editorialBatchFiles';
import snapshot from '@/static-data/snapshot.json';
// Static showcase: no network fetch, tokens, cookies or mutations.
export const API_BASE_URL = '/unavailable';
export interface ApiMeta {
  Total?: number;
  Page?: number;
  PageSize?: number;
  TotalPages?: number;
  SearchType?: string;
  Query?: string;
}

export interface ApiResponse<T> {
  Success: boolean;
  Message?: string;
  StatusCode?: number;
  Data?: T;
  Meta?: ApiMeta;
  Errors?: Record<string, string[]>;
  Timestamp?: string;
}

export interface ApiErrorData {
  message: string;
  errors?: Record<string, string[]>;
  editorialBatchIssues?: BatchIssue[];
}

export type ApiBaseQueryError =
  | {
      status: number;
      data: ApiErrorData;
    }
  | {
      status: 'FETCH_ERROR' | 'TIMEOUT_ERROR' | 'CUSTOM_ERROR';
      error: string;
      data: ApiErrorData;
    }
  | {
      status: 'PARSING_ERROR';
      originalStatus: number;
      error: string;
      data: ApiErrorData;
    };


// RTK Query uses an empty object for optional endpoint extraOptions.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export const baseQuery:BaseQueryFn<string|FetchArgs,unknown,ApiBaseQueryError,{},FetchBaseQueryMeta>=async(args)=>{
 const url=typeof args==='string'?args:args.url;const method=typeof args==='string'?'GET':args.method??'GET';
 if(method.toUpperCase()!=='GET')return {error:{status:403,data:{message:'Static showcase: unavailable'}}};
 if(url==='/stages')return {data:snapshot.stages};
 if(url==='/categories')return {data:snapshot.categories};
 if(url==='/stats')return {data:snapshot.stats};
 if(url==='/platform/brand')return {data:snapshot.brand};
 const trackList=/^\/stages\/(\d+)\/tracks$/.exec(url);
 if(trackList)return {data:(snapshot.tracks as Record<string,unknown>)[trackList[1]]??{Enabled:true,Items:[]}};
 const track=/^\/learning-tracks\/(\d+)$/.exec(url);
 if(track)return {data:(snapshot.details as Record<string,unknown>)[track[1]]??null};
 return {error:{status:404,data:{message:'Static showcase: unavailable'}}};
};
export function createFormDataQuery(
  url: string,
  method: 'POST' | 'PUT' | 'PATCH',
  formData: FormData,
): FetchArgs {
  return {
    url,
    method,
    body: formData,
  };
}